require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const prisma = require('./config/prisma');
const { errorHandler } = require('./middleware/error');

const authRoutes = require('./routes/auth.routes');
const usersRoutes = require('./routes/users.routes');
const masterRoutes = require('./routes/master.routes');
const productsRoutes = require('./routes/products.routes');
const inventoryRoutes = require('./routes/inventory.routes');
const transfersRoutes = require('./routes/transfers.routes');
const purchasesRoutes = require('./routes/purchases.routes');
const salesRoutes = require('./routes/sales.routes');
const reportsRoutes = require('./routes/reports.routes');

const app = express();

app.use(cors({ origin: '*', credentials: true }));
app.use(express.json({ limit: '4mb' }));
app.use(morgan('tiny'));

// Health
app.get('/api/health', async (req, res) => {
  res.json({ ok: true, service: 'garments-backend', time: new Date().toISOString() });
});

app.get('/api/health/db', async (req, res) => {
  try {
    const userCount = await prisma.user.count();
    const productCount = await prisma.product.count();
    res.json({ ok: true, db: 'mysql', users: userCount, products: productCount });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/health/seed', async (req, res) => {
  const [users, products, stores, suppliers, sales, transfers, purchases] = await Promise.all([
    prisma.user.count(), prisma.product.count(), prisma.store.count(),
    prisma.supplier.count(), prisma.sale.count(), prisma.stockTransfer.count(),
    prisma.purchase.count(),
  ]);
  res.json({ users, products, stores, suppliers, sales, transfers, purchases, seeded: products > 0 });
});

// Swagger
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Garments Inventory & Multi-Store Management API',
      version: '1.0.0',
      description: 'Enterprise-grade REST API for garments inventory, warehouse, transfers, purchases, POS, and reporting.',
    },
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      },
    },
    security: [{ bearerAuth: [] }],
    servers: [{ url: '/api' }],
    tags: [
      { name: 'Auth' }, { name: 'Users' }, { name: 'Products' },
      { name: 'Categories' }, { name: 'Brands' }, { name: 'Suppliers' },
      { name: 'Inventory' }, { name: 'Transfers' }, { name: 'Purchases' },
      { name: 'Sales' }, { name: 'Reports' },
    ],
  },
  apis: [],
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'Garments API Docs',
  swaggerOptions: { persistAuthorization: true },
}));

app.get('/api/openapi.json', (req, res) => res.json(swaggerSpec));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/master', masterRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/transfers', transfersRoutes);
app.use('/api/purchases', purchasesRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/reports', reportsRoutes);

app.use(errorHandler);

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
  // eslint-disable-next-line no-console
  console.log(`✓ Express server listening on http://0.0.0.0:${PORT}`);
  // eslint-disable-next-line no-console
  console.log(`  Swagger: http://localhost:${PORT}/api/docs`);
});
