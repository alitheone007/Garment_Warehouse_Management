const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

const transferItemSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive(),
});

const transferCreateSchema = z.object({
  fromWarehouseId: z.string().nullable().optional(),
  fromStoreId: z.string().nullable().optional(),
  toStoreId: z.string(),
  notes: z.string().optional().nullable(),
  items: z.array(transferItemSchema).min(1),
});

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { status, toStoreId } = req.query;
  const where = {
    ...(status && { status }),
    ...(toStoreId && { toStoreId }),
  };
  const [items, total] = await Promise.all([
    prisma.stockTransfer.findMany({
      where, skip, take,
      include: {
        fromWarehouse: { select: { id: true, name: true } },
        fromStore: { select: { id: true, name: true } },
        toStore: { select: { id: true, name: true } },
        items: { include: { product: { select: { id: true, name: true, sku: true } } } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.stockTransfer.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const item = await prisma.stockTransfer.findUnique({
    where: { id: req.params.id },
    include: {
      fromWarehouse: true, fromStore: true, toStore: true,
      items: { include: { product: true } },
      createdBy: { select: { id: true, name: true, email: true } },
    },
  });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}));

router.post('/', requireRole('ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER'), asyncHandler(async (req, res) => {
  const data = transferCreateSchema.parse(req.body);
  if (!data.fromWarehouseId && !data.fromStoreId) {
    return res.status(400).json({ error: 'Must specify fromWarehouseId or fromStoreId' });
  }
  const code = 'TR-' + Date.now().toString(36).toUpperCase();
  const transfer = await prisma.stockTransfer.create({
    data: {
      code,
      fromWarehouseId: data.fromWarehouseId || null,
      fromStoreId: data.fromStoreId || null,
      toStoreId: data.toStoreId,
      notes: data.notes,
      status: 'DRAFT',
      createdById: req.user.id,
      items: { create: data.items.map(i => ({ productId: i.productId, quantity: i.quantity })) },
    },
    include: { items: true },
  });
  await audit(req, 'CREATE', 'StockTransfer', transfer.id, { code });
  res.status(201).json(transfer);
}));

router.post('/:id/status', requireRole('ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER'),
asyncHandler(async (req, res) => {
  const schema = z.object({ status: z.enum(['REQUESTED', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', 'CANCELLED']) });
  const { status } = schema.parse(req.body);

  const transfer = await prisma.stockTransfer.findUnique({
    where: { id: req.params.id },
    include: { items: true },
  });
  if (!transfer) return res.status(404).json({ error: 'Not found' });

  // On RECEIVED: deduct from source, add to destination, write ledger
  if (status === 'RECEIVED' && transfer.status !== 'RECEIVED') {
    await prisma.$transaction(async (tx) => {
      for (const it of transfer.items) {
        // Deduct from source
        if (transfer.fromWarehouseId) {
          const ws = await tx.warehouseStock.findFirst({
            where: { warehouseId: transfer.fromWarehouseId, productId: it.productId },
          });
          if (ws) {
            const newQty = Math.max(0, ws.quantity - it.quantity);
            await tx.warehouseStock.update({ where: { id: ws.id }, data: { quantity: newQty } });
            await tx.stockLedger.create({
              data: { productId: it.productId, warehouseId: transfer.fromWarehouseId,
                type: 'TRANSFER_OUT', quantity: -it.quantity, balance: newQty, referenceId: transfer.id,
                createdBy: req.user.id },
            });
          }
        } else if (transfer.fromStoreId) {
          const ss = await tx.storeStock.findFirst({
            where: { storeId: transfer.fromStoreId, productId: it.productId },
          });
          if (ss) {
            const newQty = Math.max(0, ss.quantity - it.quantity);
            await tx.storeStock.update({ where: { id: ss.id }, data: { quantity: newQty } });
            await tx.stockLedger.create({
              data: { productId: it.productId, storeId: transfer.fromStoreId,
                type: 'TRANSFER_OUT', quantity: -it.quantity, balance: newQty, referenceId: transfer.id,
                createdBy: req.user.id },
            });
          }
        }
        // Add to destination store
        const existing = await tx.storeStock.findUnique({
          where: { storeId_productId: { storeId: transfer.toStoreId, productId: it.productId } },
        });
        let newQty;
        if (existing) {
          newQty = existing.quantity + it.quantity;
          await tx.storeStock.update({ where: { id: existing.id }, data: { quantity: newQty } });
        } else {
          newQty = it.quantity;
          await tx.storeStock.create({
            data: { storeId: transfer.toStoreId, productId: it.productId, quantity: it.quantity },
          });
        }
        await tx.stockLedger.create({
          data: { productId: it.productId, storeId: transfer.toStoreId,
            type: 'TRANSFER_IN', quantity: it.quantity, balance: newQty, referenceId: transfer.id,
            createdBy: req.user.id },
        });
        await tx.stockTransferItem.update({ where: { id: it.id }, data: { received: it.quantity } });
      }
      await tx.stockTransfer.update({
        where: { id: transfer.id }, data: { status, receivedAt: new Date() },
      });
    });
  } else {
    await prisma.stockTransfer.update({ where: { id: transfer.id }, data: { status } });
  }

  await audit(req, 'STATUS_CHANGE', 'StockTransfer', transfer.id, { from: transfer.status, to: status });
  const updated = await prisma.stockTransfer.findUnique({
    where: { id: transfer.id },
    include: { items: { include: { product: true } }, toStore: true, fromStore: true, fromWarehouse: true },
  });
  res.json(updated);
}));

module.exports = router;
