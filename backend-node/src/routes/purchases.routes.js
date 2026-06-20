const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

const purchaseItemSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive(),
  costPrice: z.number().nonnegative(),
});

const purchaseSchema = z.object({
  supplierId: z.string(),
  warehouseId: z.string(),
  notes: z.string().optional().nullable(),
  items: z.array(purchaseItemSchema).min(1),
});

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { status, supplierId } = req.query;
  const where = {
    ...(status && { status }),
    ...(supplierId && { supplierId }),
  };
  const [items, total] = await Promise.all([
    prisma.purchase.findMany({
      where, skip, take,
      include: {
        supplier: { select: { id: true, name: true } },
        warehouse: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.purchase.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const item = await prisma.purchase.findUnique({
    where: { id: req.params.id },
    include: {
      supplier: true, warehouse: true,
      items: { include: { product: true } },
      createdBy: { select: { id: true, name: true } },
    },
  });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}));

router.post('/', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = purchaseSchema.parse(req.body);
  const subtotal = data.items.reduce((s, i) => s + i.quantity * i.costPrice, 0);
  const tax = subtotal * 0.0;
  const total = subtotal + tax;
  const code = 'PO-' + Date.now().toString(36).toUpperCase();
  const purchase = await prisma.purchase.create({
    data: {
      code,
      supplierId: data.supplierId,
      warehouseId: data.warehouseId,
      notes: data.notes,
      status: 'ORDERED',
      subtotal, tax, total,
      createdById: req.user.id,
      items: { create: data.items.map(i => ({
        productId: i.productId, quantity: i.quantity, costPrice: i.costPrice,
        lineTotal: i.quantity * i.costPrice,
      })) },
    },
    include: { items: true },
  });
  await audit(req, 'CREATE', 'Purchase', purchase.id, { code, total });
  res.status(201).json(purchase);
}));

router.post('/:id/receive', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const purchase = await prisma.purchase.findUnique({
    where: { id: req.params.id }, include: { items: true },
  });
  if (!purchase) return res.status(404).json({ error: 'Not found' });
  if (purchase.status === 'RECEIVED') return res.status(400).json({ error: 'Already received' });

  await prisma.$transaction(async (tx) => {
    for (const it of purchase.items) {
      const existing = await tx.warehouseStock.findUnique({
        where: { productId: it.productId },
      });
      let newQty;
      if (existing) {
        newQty = existing.quantity + it.quantity;
        await tx.warehouseStock.update({ where: { id: existing.id }, data: { quantity: newQty } });
      } else {
        newQty = it.quantity;
        await tx.warehouseStock.create({
          data: { warehouseId: purchase.warehouseId, productId: it.productId, quantity: it.quantity },
        });
      }
      await tx.stockLedger.create({
        data: { productId: it.productId, warehouseId: purchase.warehouseId,
          type: 'RECEIPT', quantity: it.quantity, balance: newQty, referenceId: purchase.id,
          createdBy: req.user.id },
      });
      await tx.purchaseItem.update({ where: { id: it.id }, data: { received: it.quantity } });
    }
    await tx.purchase.update({
      where: { id: purchase.id }, data: { status: 'RECEIVED', receivedAt: new Date() },
    });
  });

  await audit(req, 'RECEIVE', 'Purchase', purchase.id);
  const updated = await prisma.purchase.findUnique({
    where: { id: purchase.id },
    include: { items: { include: { product: true } }, supplier: true, warehouse: true },
  });
  res.json(updated);
}));

router.post('/:id/cancel', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const purchase = await prisma.purchase.update({
    where: { id: req.params.id }, data: { status: 'CANCELLED' },
  });
  await audit(req, 'CANCEL', 'Purchase', purchase.id);
  res.json(purchase);
}));

module.exports = router;
