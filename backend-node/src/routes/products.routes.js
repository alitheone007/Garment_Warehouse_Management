const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

const productSchema = z.object({
  sku: z.string().min(1),
  barcode: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional().nullable(),
  brandId: z.string(),
  categoryId: z.string(),
  gender: z.enum(['MEN', 'WOMEN', 'UNISEX', 'KIDS']),
  color: z.string(),
  size: z.string(),
  costPrice: z.number().nonnegative(),
  sellingPrice: z.number().nonnegative(),
  taxRate: z.number().nonnegative().optional(),
  imageUrl: z.string().optional().nullable(),
  reorderLevel: z.number().int().nonnegative().optional(),
  active: z.boolean().optional(),
});

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { search, categoryId, brandId, gender, active, sort = 'name', order = 'asc' } = req.query;
  const where = {
    ...(search && {
      OR: [
        { name: { contains: search } },
        { sku: { contains: search } },
        { barcode: { contains: search } },
      ],
    }),
    ...(categoryId && { categoryId }),
    ...(brandId && { brandId }),
    ...(gender && { gender }),
    ...(active !== undefined && { active: active === 'true' }),
  };
  const validSort = ['name', 'sku', 'sellingPrice', 'createdAt'].includes(sort) ? sort : 'name';
  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where, skip, take,
      orderBy: { [validSort]: order === 'desc' ? 'desc' : 'asc' },
      include: {
        brand: { select: { id: true, name: true } },
        category: { select: { id: true, name: true } },
        warehouseStock: { select: { quantity: true, damagedQty: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.get('/barcode/:barcode', asyncHandler(async (req, res) => {
  const item = await prisma.product.findUnique({
    where: { barcode: req.params.barcode },
    include: { brand: true, category: true, warehouseStock: true },
  });
  if (!item) return res.status(404).json({ error: 'Product not found' });
  res.json(item);
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const item = await prisma.product.findUnique({
    where: { id: req.params.id },
    include: {
      brand: true,
      category: true,
      warehouseStock: true,
      storeStock: { include: { store: { select: { id: true, name: true, code: true } } } },
    },
  });
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
}));

router.post('/', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = productSchema.parse(req.body);
  const item = await prisma.product.create({ data });
  await audit(req, 'CREATE', 'Product', item.id, { sku: item.sku });
  res.status(201).json(item);
}));

router.put('/:id', requireRole('ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req, res) => {
  const data = productSchema.partial().parse(req.body);
  const item = await prisma.product.update({ where: { id: req.params.id }, data });
  await audit(req, 'UPDATE', 'Product', item.id);
  res.json(item);
}));

router.delete('/:id', requireRole('ADMIN'), asyncHandler(async (req, res) => {
  await prisma.product.update({ where: { id: req.params.id }, data: { active: false } });
  await audit(req, 'DELETE', 'Product', req.params.id);
  res.json({ success: true });
}));

module.exports = router;
