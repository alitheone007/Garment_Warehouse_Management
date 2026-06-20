const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

const saleItemSchema = z.object({
  productId: z.string(),
  quantity: z.number().int().positive(),
  price: z.number().nonnegative(),
  discount: z.number().nonnegative().optional(),
});

const saleSchema = z.object({
  storeId: z.string(),
  customerName: z.string().optional().nullable(),
  customerPhone: z.string().optional().nullable(),
  paymentMode: z.string().optional(),
  discount: z.number().nonnegative().optional(),
  taxRate: z.number().nonnegative().optional(), // percent
  items: z.array(saleItemSchema).min(1),
});

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { storeId, from, to } = req.query;
  const where = {
    ...(storeId && { storeId }),
    ...((from || to) && {
      createdAt: {
        ...(from && { gte: new Date(from) }),
        ...(to && { lte: new Date(to) }),
      },
    }),
  };
  const [items, total] = await Promise.all([
    prisma.sale.findMany({
      where, skip, take,
      include: {
        store: { select: { id: true, name: true } },
        cashier: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.sale.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const item = await prisma.sale.findUnique({
    where: { id: req.params.id },
    include: {
      store: true,
      cashier: { select: { id: true, name: true } },
      items: { include: { product: true } },
    },
  });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}));

router.post('/', requireRole('ADMIN', 'STORE_MANAGER', 'CASHIER'), asyncHandler(async (req, res) => {
  const data = saleSchema.parse(req.body);
  const subtotal = data.items.reduce((s, i) => s + (i.quantity * i.price - (i.discount || 0)), 0);
  const discount = data.discount || 0;
  const taxRate = data.taxRate || 0;
  const tax = (subtotal - discount) * (taxRate / 100);
  const total = subtotal - discount + tax;
  const invoiceNo = 'INV-' + Date.now().toString(36).toUpperCase();

  const sale = await prisma.$transaction(async (tx) => {
    // Verify stock
    for (const it of data.items) {
      const ss = await tx.storeStock.findUnique({
        where: { storeId_productId: { storeId: data.storeId, productId: it.productId } },
      });
      if (!ss || ss.quantity < it.quantity) {
        throw Object.assign(new Error(`Insufficient stock for product ${it.productId}`), { status: 400 });
      }
    }
    const created = await tx.sale.create({
      data: {
        invoiceNo, storeId: data.storeId, cashierId: req.user.id,
        customerName: data.customerName, customerPhone: data.customerPhone,
        paymentMode: data.paymentMode || 'CASH',
        subtotal, discount, tax, total,
        items: { create: data.items.map(i => ({
          productId: i.productId, quantity: i.quantity,
          price: i.price, discount: i.discount || 0,
          lineTotal: i.quantity * i.price - (i.discount || 0),
        })) },
      },
      include: { items: { include: { product: true } }, store: true },
    });
    // Deduct stock and ledger
    for (const it of data.items) {
      const ss = await tx.storeStock.findUnique({
        where: { storeId_productId: { storeId: data.storeId, productId: it.productId } },
      });
      const newQty = ss.quantity - it.quantity;
      await tx.storeStock.update({ where: { id: ss.id }, data: { quantity: newQty } });
      await tx.stockLedger.create({
        data: { productId: it.productId, storeId: data.storeId, type: 'SALE',
          quantity: -it.quantity, balance: newQty, referenceId: created.id,
          createdBy: req.user.id },
      });
    }
    return created;
  });

  await audit(req, 'SALE', 'Sale', sale.id, { invoiceNo, total });
  res.status(201).json(sale);
}));

module.exports = router;
