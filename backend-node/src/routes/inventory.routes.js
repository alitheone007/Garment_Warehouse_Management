const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

// ============== WAREHOUSES ==============
router.get('/warehouses', asyncHandler(async (req, res) => {
  const items = await prisma.warehouse.findMany({ orderBy: { name: 'asc' } });
  res.json({ items });
}));

// ============== STORES ==============
router.get('/stores', asyncHandler(async (req, res) => {
  const items = await prisma.store.findMany({ orderBy: { name: 'asc' } });
  res.json({ items });
}));

router.get('/stores/:id', asyncHandler(async (req, res) => {
  const item = await prisma.store.findUnique({
    where: { id: req.params.id },
    include: { _count: { select: { stock: true, sales: true, users: true } } },
  });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}));

const storeSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  manager: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

router.post('/stores', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const data = storeSchema.parse(req.body);
  const item = await prisma.store.create({ data });
  await audit(req, 'CREATE', 'Store', item.id);
  res.status(201).json(item);
}));

router.put('/stores/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  const data = storeSchema.partial().parse(req.body);
  const item = await prisma.store.update({ where: { id: req.params.id }, data });
  await audit(req, 'UPDATE', 'Store', item.id);
  res.json(item);
}));

// ============== WAREHOUSE INVENTORY ==============
router.get('/warehouse-stock', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { search, lowStock } = req.query;
  const where = {
    ...(search && {
      product: {
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
        ],
      },
    }),
  };
  let items = await prisma.warehouseStock.findMany({
    where, skip, take,
    include: { product: { include: { brand: true, category: true } }, warehouse: true },
    orderBy: { updatedAt: 'desc' },
  });
  if (lowStock === 'true') {
    items = items.filter(s => s.quantity <= (s.product.reorderLevel || 10));
  }
  const total = await prisma.warehouseStock.count({ where });
  res.json({ items, total, page, limit });
}));

// Stock adjustment / damage / receipt
const adjustSchema = z.object({
  warehouseId: z.string(),
  productId: z.string(),
  quantity: z.number().int(),
  type: z.enum(['RECEIPT', 'ADJUSTMENT_IN', 'ADJUSTMENT_OUT', 'DAMAGE']),
  reason: z.string().optional().nullable(),
});

router.post('/warehouse-stock/adjust', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = adjustSchema.parse(req.body);
  const ws = await prisma.warehouseStock.findFirst({
    where: { warehouseId: data.warehouseId, productId: data.productId },
  });

  const delta = ['RECEIPT', 'ADJUSTMENT_IN'].includes(data.type) ? data.quantity : -Math.abs(data.quantity);
  const isDamage = data.type === 'DAMAGE';

  let stock;
  if (!ws) {
    stock = await prisma.warehouseStock.create({
      data: {
        warehouseId: data.warehouseId,
        productId: data.productId,
        quantity: isDamage ? 0 : Math.max(0, delta),
        damagedQty: isDamage ? Math.abs(data.quantity) : 0,
      },
    });
  } else {
    stock = await prisma.warehouseStock.update({
      where: { id: ws.id },
      data: {
        quantity: isDamage ? Math.max(0, ws.quantity - Math.abs(data.quantity)) : Math.max(0, ws.quantity + delta),
        damagedQty: isDamage ? ws.damagedQty + Math.abs(data.quantity) : ws.damagedQty,
      },
    });
  }

  await prisma.stockLedger.create({
    data: {
      productId: data.productId,
      warehouseId: data.warehouseId,
      type: data.type,
      quantity: delta,
      balance: stock.quantity,
      reason: data.reason,
      createdBy: req.user.id,
    },
  });
  await audit(req, data.type, 'WarehouseStock', stock.id, data);
  res.json(stock);
}));

// ============== STORE INVENTORY ==============
router.get('/store-stock', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { storeId, search } = req.query;
  const where = {
    ...(storeId && { storeId }),
    ...(search && {
      product: {
        OR: [
          { name: { contains: search } },
          { sku: { contains: search } },
        ],
      },
    }),
  };
  const [items, total] = await Promise.all([
    prisma.storeStock.findMany({
      where, skip, take,
      include: { product: { include: { brand: true, category: true } }, store: true },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.storeStock.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

// ============== STOCK LEDGER ==============
router.get('/ledger', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { productId, warehouseId, storeId, type } = req.query;
  const where = {
    ...(productId && { productId }),
    ...(warehouseId && { warehouseId }),
    ...(storeId && { storeId }),
    ...(type && { type }),
  };
  const [items, total] = await Promise.all([
    prisma.stockLedger.findMany({
      where, skip, take,
      include: { product: { select: { id: true, name: true, sku: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.stockLedger.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

module.exports = router;
