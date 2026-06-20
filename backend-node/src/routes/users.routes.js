const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { requireAuth, requireRole, audit } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();

const userCreateSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(2),
  role: z.enum(['ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER', 'CASHIER', 'AUDITOR']),
  storeId: z.string().nullable().optional(),
  active: z.boolean().optional(),
});

router.use(requireAuth, requireRole('ADMIN'));

router.get('/', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { search, role, storeId } = req.query;
  const where = {
    ...(search && {
      OR: [
        { email: { contains: search } },
        { name: { contains: search } },
      ],
    }),
    ...(role && { role }),
    ...(storeId && { storeId }),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take,
      orderBy: { createdAt: 'desc' },
      select: { id: true, email: true, name: true, role: true, storeId: true, active: true, createdAt: true,
        store: { select: { id: true, name: true } } },
    }),
    prisma.user.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

router.post('/', asyncHandler(async (req, res) => {
  const data = userCreateSchema.parse(req.body);
  const { hashPassword } = require('../utils/auth');
  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      passwordHash,
      name: data.name,
      role: data.role,
      storeId: data.storeId || null,
      active: data.active ?? true,
    },
    select: { id: true, email: true, name: true, role: true, storeId: true, active: true },
  });
  await audit(req, 'CREATE', 'User', user.id, { email: user.email });
  res.status(201).json(user);
}));

router.put('/:id', asyncHandler(async (req, res) => {
  const schema = userCreateSchema.partial().extend({ password: z.string().min(6).optional() });
  const data = schema.parse(req.body);
  const update = { ...data };
  if (data.password) {
    const { hashPassword } = require('../utils/auth');
    update.passwordHash = await hashPassword(data.password);
    delete update.password;
  }
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: update,
    select: { id: true, email: true, name: true, role: true, storeId: true, active: true },
  });
  await audit(req, 'UPDATE', 'User', user.id);
  res.json(user);
}));

router.delete('/:id', asyncHandler(async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: 'Cannot delete yourself' });
  await prisma.user.update({ where: { id: req.params.id }, data: { active: false } });
  await audit(req, 'DELETE', 'User', req.params.id);
  res.json({ success: true });
}));

module.exports = router;
