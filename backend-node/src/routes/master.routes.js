const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

// ============== CATEGORIES ==============
const categorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

router.get('/categories', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { search } = req.query;
  const where = search ? { name: { contains: search } } : {};
  const [items, total] = await Promise.all([
    prisma.category.findMany({ where, skip, take, orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } } }),
    prisma.category.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.post('/categories', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = categorySchema.parse(req.body);
  const item = await prisma.category.create({ data });
  await audit(req, 'CREATE', 'Category', item.id);
  res.status(201).json(item);
}));

router.put('/categories/:id', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = categorySchema.partial().parse(req.body);
  const item = await prisma.category.update({ where: { id: req.params.id }, data });
  await audit(req, 'UPDATE', 'Category', item.id);
  res.json(item);
}));

router.delete('/categories/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  await prisma.category.update({ where: { id: req.params.id }, data: { active: false } });
  await audit(req, 'DELETE', 'Category', req.params.id);
  res.json({ success: true });
}));

// ============== BRANDS ==============
const brandSchema = z.object({
  name: z.string().min(1),
  country: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

router.get('/brands', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { search } = req.query;
  const where = search ? { name: { contains: search } } : {};
  const [items, total] = await Promise.all([
    prisma.brand.findMany({ where, skip, take, orderBy: { name: 'asc' },
      include: { _count: { select: { products: true } } } }),
    prisma.brand.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.post('/brands', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = brandSchema.parse(req.body);
  const item = await prisma.brand.create({ data });
  await audit(req, 'CREATE', 'Brand', item.id);
  res.status(201).json(item);
}));

router.put('/brands/:id', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = brandSchema.partial().parse(req.body);
  const item = await prisma.brand.update({ where: { id: req.params.id }, data });
  await audit(req, 'UPDATE', 'Brand', item.id);
  res.json(item);
}));

router.delete('/brands/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  await prisma.brand.update({ where: { id: req.params.id }, data: { active: false } });
  await audit(req, 'DELETE', 'Brand', req.params.id);
  res.json({ success: true });
}));

// ============== SUPPLIERS ==============
const supplierSchema = z.object({
  name: z.string().min(1),
  contactPerson: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  phone: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  city: z.string().optional().nullable(),
  taxId: z.string().optional().nullable(),
  active: z.boolean().optional(),
});

router.get('/suppliers', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { search } = req.query;
  const where = search ? { OR: [
    { name: { contains: search } },
    { email: { contains: search } },
    { city: { contains: search } },
  ] } : {};
  const [items, total] = await Promise.all([
    prisma.supplier.findMany({ where, skip, take, orderBy: { name: 'asc' } }),
    prisma.supplier.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.get('/suppliers/:id', asyncHandler(async (req, res) => {
  const item = await prisma.supplier.findUnique({
    where: { id: req.params.id },
    include: { purchases: { take: 10, orderBy: { createdAt: 'desc' } } },
  });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}));

router.post('/suppliers', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = supplierSchema.parse(req.body);
  const item = await prisma.supplier.create({ data });
  await audit(req, 'CREATE', 'Supplier', item.id);
  res.status(201).json(item);
}));

router.put('/suppliers/:id', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = supplierSchema.partial().parse(req.body);
  const item = await prisma.supplier.update({ where: { id: req.params.id }, data });
  await audit(req, 'UPDATE', 'Supplier', item.id);
  res.json(item);
}));

router.delete('/suppliers/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  await prisma.supplier.update({ where: { id: req.params.id }, data: { active: false } });
  await audit(req, 'DELETE', 'Supplier', req.params.id);
  res.json({ success: true });
}));

module.exports = router;
