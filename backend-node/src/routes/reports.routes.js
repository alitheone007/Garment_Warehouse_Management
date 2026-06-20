const express = require('express');
const prisma = require('../config/prisma');
const { requireAuth } = require('../middleware/auth');
const { asyncHandler, parsePagination } = require('../middleware/error');

const router = express.Router();
router.use(requireAuth);

// Dashboard KPIs
router.get('/dashboard', asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    productCount, storeCount, supplierCount,
    pendingTransfers, lowStockCount,
    inventoryValueAgg, todaySales, todaySalesCount,
    purchasesThisMonth,
  ] = await Promise.all([
    prisma.product.count({ where: { active: true } }),
    prisma.store.count({ where: { active: true } }),
    prisma.supplier.count({ where: { active: true } }),
    prisma.stockTransfer.count({ where: { status: { in: ['REQUESTED', 'APPROVED', 'IN_TRANSIT'] } } }),
    prisma.$queryRaw`
      SELECT COUNT(*) as c FROM WarehouseStock ws
      JOIN Product p ON p.id = ws.productId
      WHERE ws.quantity <= p.reorderLevel
    `,
    prisma.$queryRaw`
      SELECT COALESCE(SUM(ws.quantity * p.costPrice), 0) as value
      FROM WarehouseStock ws JOIN Product p ON p.id = ws.productId
    `,
    prisma.sale.aggregate({ where: { createdAt: { gte: today } }, _sum: { total: true } }),
    prisma.sale.count({ where: { createdAt: { gte: today } } }),
    prisma.purchase.aggregate({
      where: { createdAt: { gte: new Date(today.getFullYear(), today.getMonth(), 1) } },
      _sum: { total: true },
      _count: true,
    }),
  ]);

  // Top products by sale qty (last 30 days)
  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const topProductsRaw = await prisma.saleItem.groupBy({
    by: ['productId'], _sum: { quantity: true, lineTotal: true },
    orderBy: { _sum: { quantity: 'desc' } }, take: 5,
    where: { sale: { createdAt: { gte: thirtyDaysAgo } } },
  });
  const topProducts = await Promise.all(topProductsRaw.map(async (t) => {
    const p = await prisma.product.findUnique({
      where: { id: t.productId },
      select: { id: true, name: true, sku: true, imageUrl: true },
    });
    return { ...p, qty: t._sum.quantity, revenue: t._sum.lineTotal };
  }));

  // Top stores by sales (last 30 days)
  const topStoresRaw = await prisma.sale.groupBy({
    by: ['storeId'], _sum: { total: true }, _count: true,
    orderBy: { _sum: { total: 'desc' } }, take: 5,
    where: { createdAt: { gte: thirtyDaysAgo } },
  });
  const topStores = await Promise.all(topStoresRaw.map(async (t) => {
    const s = await prisma.store.findUnique({
      where: { id: t.storeId }, select: { id: true, name: true, code: true, city: true },
    });
    return { ...s, revenue: t._sum.total, transactions: t._count };
  }));

  // Sales trend (last 14 days)
  const salesTrend = await prisma.$queryRaw`
    SELECT DATE(createdAt) as date, SUM(total) as revenue, COUNT(*) as txns
    FROM Sale
    WHERE createdAt >= DATE_SUB(NOW(), INTERVAL 14 DAY)
    GROUP BY DATE(createdAt)
    ORDER BY DATE(createdAt) ASC
  `;

  res.json({
    counts: { products: productCount, stores: storeCount, suppliers: supplierCount },
    inventoryValue: Number(inventoryValueAgg[0]?.value || 0),
    lowStock: Number(lowStockCount[0]?.c || 0),
    pendingTransfers,
    todaySales: { revenue: Number(todaySales._sum.total || 0), count: todaySalesCount },
    purchasesThisMonth: { total: Number(purchasesThisMonth._sum.total || 0), count: purchasesThisMonth._count },
    topProducts,
    topStores,
    salesTrend: salesTrend.map(r => ({
      date: r.date instanceof Date ? r.date.toISOString().slice(0, 10) : String(r.date),
      revenue: Number(r.revenue), txns: Number(r.txns),
    })),
  });
}));

// Inventory Valuation Report
router.get('/inventory-valuation', asyncHandler(async (req, res) => {
  const rows = await prisma.$queryRaw`
    SELECT c.name as category, COUNT(DISTINCT p.id) as products,
      SUM(ws.quantity) as units, SUM(ws.quantity * p.costPrice) as costValue,
      SUM(ws.quantity * p.sellingPrice) as retailValue
    FROM Product p
    JOIN Category c ON c.id = p.categoryId
    LEFT JOIN WarehouseStock ws ON ws.productId = p.id
    GROUP BY c.id, c.name
    ORDER BY costValue DESC
  `;
  res.json({ items: rows.map(r => ({
    category: r.category, products: Number(r.products),
    units: Number(r.units || 0), costValue: Number(r.costValue || 0), retailValue: Number(r.retailValue || 0),
  })) });
}));

// Sales by Store
router.get('/sales-by-store', asyncHandler(async (req, res) => {
  const { from, to } = req.query;
  const where = {};
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }
  const grouped = await prisma.sale.groupBy({
    by: ['storeId'], _sum: { total: true, subtotal: true, discount: true }, _count: true,
    where, orderBy: { _sum: { total: 'desc' } },
  });
  const items = await Promise.all(grouped.map(async g => {
    const s = await prisma.store.findUnique({ where: { id: g.storeId }, select: { name: true, code: true, city: true } });
    return { ...s, revenue: Number(g._sum.total || 0), discount: Number(g._sum.discount || 0), transactions: g._count };
  }));
  res.json({ items });
}));

// Sales by Product
router.get('/sales-by-product', asyncHandler(async (req, res) => {
  const grouped = await prisma.saleItem.groupBy({
    by: ['productId'], _sum: { quantity: true, lineTotal: true },
    orderBy: { _sum: { lineTotal: 'desc' } }, take: 50,
  });
  const items = await Promise.all(grouped.map(async g => {
    const p = await prisma.product.findUnique({
      where: { id: g.productId },
      select: { name: true, sku: true, brand: { select: { name: true } }, category: { select: { name: true } } },
    });
    return { ...p, qty: Number(g._sum.quantity || 0), revenue: Number(g._sum.lineTotal || 0) };
  }));
  res.json({ items });
}));

// Low Stock Report
router.get('/low-stock', asyncHandler(async (req, res) => {
  const rows = await prisma.$queryRaw`
    SELECT p.id, p.name, p.sku, p.reorderLevel, ws.quantity,
      b.name as brand, c.name as category
    FROM WarehouseStock ws
    JOIN Product p ON p.id = ws.productId
    JOIN Brand b ON b.id = p.brandId
    JOIN Category c ON c.id = p.categoryId
    WHERE ws.quantity <= p.reorderLevel AND p.active = 1
    ORDER BY (p.reorderLevel - ws.quantity) DESC
    LIMIT 100
  `;
  res.json({ items: rows.map(r => ({ ...r, quantity: Number(r.quantity), reorderLevel: Number(r.reorderLevel) })) });
}));

// Dead Stock Report (no sales in last 90 days, but stock > 0)
router.get('/dead-stock', asyncHandler(async (req, res) => {
  const rows = await prisma.$queryRaw`
    SELECT p.id, p.name, p.sku, ws.quantity, p.costPrice,
      b.name as brand, c.name as category
    FROM Product p
    JOIN WarehouseStock ws ON ws.productId = p.id
    JOIN Brand b ON b.id = p.brandId
    JOIN Category c ON c.id = p.categoryId
    LEFT JOIN SaleItem si ON si.productId = p.id
    LEFT JOIN Sale s ON s.id = si.saleId AND s.createdAt >= DATE_SUB(NOW(), INTERVAL 90 DAY)
    WHERE ws.quantity > 0
    GROUP BY p.id, p.name, p.sku, ws.quantity, p.costPrice, b.name, c.name
    HAVING COUNT(s.id) = 0
    ORDER BY ws.quantity DESC
    LIMIT 100
  `;
  res.json({ items: rows.map(r => ({ ...r, quantity: Number(r.quantity), costPrice: Number(r.costPrice) })) });
}));

// Purchase Analysis
router.get('/purchase-analysis', asyncHandler(async (req, res) => {
  const grouped = await prisma.purchase.groupBy({
    by: ['supplierId'], _sum: { total: true }, _count: true,
    orderBy: { _sum: { total: 'desc' } }, take: 20,
  });
  const items = await Promise.all(grouped.map(async g => {
    const s = await prisma.supplier.findUnique({ where: { id: g.supplierId }, select: { name: true, city: true } });
    return { ...s, totalSpend: Number(g._sum.total || 0), orders: g._count };
  }));
  res.json({ items });
}));

// Stock Movement Report
router.get('/stock-movement', asyncHandler(async (req, res) => {
  const { productId, from, to } = req.query;
  const where = {};
  if (productId) where.productId = productId;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }
  const items = await prisma.stockLedger.findMany({
    where,
    include: { product: { select: { name: true, sku: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  res.json({ items });
}));

// Audit Logs
router.get('/audit', asyncHandler(async (req, res) => {
  const { page, limit, skip, take } = parsePagination(req.query);
  const { entityType, userId } = req.query;
  const where = {
    ...(entityType && { entityType }),
    ...(userId && { userId }),
  };
  const [items, total] = await Promise.all([
    prisma.auditLog.findMany({
      where, skip, take,
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.auditLog.count({ where }),
  ]);
  res.json({ items, total, page, limit });
}));

module.exports = router;
