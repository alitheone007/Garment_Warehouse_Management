const express = require('express');
const { z } = require('zod');
const prisma = require('../config/prisma');
const { hashPassword, verifyPassword, signToken } = require('../utils/auth');
const { requireAuth, audit } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/error');

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = loginSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !user.active) return res.status(401).json({ error: 'Invalid credentials' });
  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });
  const token = signToken({ sub: user.id, role: user.role });
  await audit(req, 'LOGIN', 'User', user.id, { email });
  res.json({
    token,
    user: { id: user.id, email: user.email, name: user.name, role: user.role, storeId: user.storeId },
  });
}));

router.post('/register', requireAuth, asyncHandler(async (req, res) => {
  if (req.user.role !== 'ADMIN') return res.status(403).json({ error: 'Only admin can register users' });
  const schema = z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(2),
    role: z.enum(['ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER', 'CASHIER', 'AUDITOR']),
    storeId: z.string().optional().nullable(),
  });
  const data = schema.parse(req.body);
  const passwordHash = await hashPassword(data.password);
  const user = await prisma.user.create({
    data: {
      email: data.email.toLowerCase(),
      passwordHash,
      name: data.name,
      role: data.role,
      storeId: data.storeId || null,
    },
  });
  await audit(req, 'CREATE', 'User', user.id, { email: user.email, role: user.role });
  res.status(201).json({ id: user.id, email: user.email, name: user.name, role: user.role });
}));

router.get('/me', requireAuth, asyncHandler(async (req, res) => {
  res.json(req.user);
}));

router.post('/forgot-password', asyncHandler(async (req, res) => {
  const schema = z.object({ email: z.string().email() });
  const { email } = schema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user) return res.json({ message: 'If account exists, reset link sent' });
  const token = require('crypto').randomBytes(32).toString('hex');
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      token,
      expiresAt: new Date(Date.now() + 3600 * 1000),
    },
  });
  // eslint-disable-next-line no-console
  console.log(`[forgot-password] Reset token for ${email}: ${token}`);
  res.json({ message: 'If account exists, reset link sent', devToken: token });
}));

router.post('/reset-password', asyncHandler(async (req, res) => {
  const schema = z.object({ token: z.string(), password: z.string().min(6) });
  const { token, password } = schema.parse(req.body);
  const t = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!t || t.used || t.expiresAt < new Date()) return res.status(400).json({ error: 'Invalid or expired token' });
  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: t.userId }, data: { passwordHash } }),
    prisma.passwordResetToken.update({ where: { id: t.id }, data: { used: true } }),
  ]);
  res.json({ message: 'Password reset successful' });
}));

module.exports = router;
