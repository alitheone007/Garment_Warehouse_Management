// Seed realistic garment inventory data (reduced volume per user choice)
require('dotenv').config();
const { faker } = require('@faker-js/faker');
const prisma = require('../config/prisma');
const { hashPassword } = require('../utils/auth');

const COUNTS = {
  products: 120,
  categories: 15,
  brands: 20,
  suppliers: 25,
  warehouseStock: 1, // 1 per product
  stores: 8,
  storeStockPerStore: 60,
  users: 12,
  purchases: 40,
  sales: 250,
  transfers: 60,
};

const CATEGORIES = [
  'Shirts', 'T-Shirts', 'Jeans', 'Sarees', 'Kurtas', 'Dresses', 'Jackets',
  'Kids Wear', 'Sports Wear', 'Trousers', 'Skirts', 'Innerwear', 'Footwear',
  'Accessories', 'Ethnic Wear',
];

const BRAND_NAMES = [
  'UrbanWeave', 'Cottonia', 'Levix', 'Stitchcraft', 'Bombay Threads',
  'Maharaja', 'Indigo Republic', 'Wovenly', 'Streetline', 'Northstar',
  'Velvet & Co.', 'Saraswati Silks', 'Khadi Modern', 'Zenith Apparels',
  'Folded', 'Roughwear', 'BlueOx', 'Tropic Linen', 'Heritage Wear', 'Aksh',
];

const GARMENT_DATA = {
  'Shirts': ['Oxford Button-down', 'Linen Casual Shirt', 'Formal Slim Fit Shirt', 'Flannel Check Shirt', 'Mandarin Collar Shirt'],
  'T-Shirts': ['Cotton Crew Neck Tee', 'V-Neck Tee', 'Polo T-Shirt', 'Graphic Print Tee', 'Henley T-Shirt'],
  'Jeans': ['Slim Fit Jeans', 'Regular Straight Jeans', 'Distressed Skinny Jeans', 'High-Waist Mom Jeans', 'Bootcut Jeans'],
  'Sarees': ['Banarasi Silk Saree', 'Kanjivaram Saree', 'Cotton Handloom Saree', 'Georgette Printed Saree', 'Chanderi Saree'],
  'Kurtas': ['Cotton Anarkali Kurta', 'Linen Straight Kurta', 'Embroidered Pathani Kurta', 'Block Print Kurta', 'Silk Sherwani'],
  'Dresses': ['A-Line Midi Dress', 'Floral Wrap Dress', 'Bodycon Dress', 'Maxi Sundress', 'Off-Shoulder Dress'],
  'Jackets': ['Denim Jacket', 'Bomber Jacket', 'Quilted Puffer', 'Leather Biker Jacket', 'Hooded Windcheater'],
  'Kids Wear': ['Kids Cotton Romper', 'Kids Cartoon Tee', 'Kids Pull-On Shorts', 'Kids Frock', 'Kids Hoodie'],
  'Sports Wear': ['Running Shorts', 'Sports Bra', 'Track Pants', 'Performance Tee', 'Compression Tights'],
  'Trousers': ['Chinos', 'Formal Trouser', 'Cargo Pants', 'Linen Pants', 'Joggers'],
  'Skirts': ['Pleated Midi Skirt', 'A-Line Mini Skirt', 'Denim Skirt', 'Pencil Skirt', 'Wrap Skirt'],
  'Innerwear': ['Cotton Brief', 'Boxer Shorts', 'Camisole', 'Thermal Top', 'Slip'],
  'Footwear': ['Sneakers', 'Loafers', 'Sandals', 'Heels', 'Ankle Boots'],
  'Accessories': ['Leather Belt', 'Silk Scarf', 'Beanie', 'Sunglasses Case', 'Tote Bag'],
  'Ethnic Wear': ['Lehenga Choli', 'Salwar Suit', 'Dupatta', 'Sherwani', 'Dhoti Set'],
};

const COLORS = ['Black', 'White', 'Navy', 'Maroon', 'Beige', 'Olive', 'Pink', 'Charcoal', 'Mustard', 'Teal', 'Indigo', 'Cream'];
const SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '28', '30', '32', '34', '36', '38', 'Free Size'];
const GENDERS = ['MEN', 'WOMEN', 'UNISEX', 'KIDS'];

const IMAGE_URLS = [
  'https://images.unsplash.com/photo-1562157873-818bc0726f68?w=400',
  'https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?w=400',
  'https://images.unsplash.com/photo-1693443687750-611ad77f3aba?w=400',
  'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=400',
  'https://images.unsplash.com/photo-1542272604-787c3835535d?w=400',
  'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=400',
  'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=400',
  'https://images.unsplash.com/photo-1571945153237-4929e783af4a?w=400',
];

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function main() {
  // eslint-disable-next-line no-console
  console.log('Wiping existing data...');
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.stockLedger.deleteMany(),
    prisma.saleItem.deleteMany(),
    prisma.sale.deleteMany(),
    prisma.purchaseItem.deleteMany(),
    prisma.purchase.deleteMany(),
    prisma.stockTransferItem.deleteMany(),
    prisma.stockTransfer.deleteMany(),
    prisma.warehouseStock.deleteMany(),
    prisma.storeStock.deleteMany(),
    prisma.product.deleteMany(),
    prisma.brand.deleteMany(),
    prisma.category.deleteMany(),
    prisma.supplier.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.user.deleteMany(),
    prisma.store.deleteMany(),
    prisma.warehouse.deleteMany(),
  ]);

  // eslint-disable-next-line no-console
  console.log('Creating warehouse...');
  const warehouse = await prisma.warehouse.create({
    data: { name: 'Central Warehouse - Mumbai', code: 'WH-MUM-01',
      address: faker.location.streetAddress(), city: 'Mumbai' },
  });

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.stores} stores...`);
  const indianCities = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Kolkata', 'Hyderabad', 'Pune', 'Ahmedabad', 'Jaipur', 'Lucknow'];
  const stores = [];
  for (let i = 0; i < COUNTS.stores; i++) {
    const city = indianCities[i % indianCities.length];
    const store = await prisma.store.create({
      data: {
        name: `${city} - ${faker.location.street()} Outlet`,
        code: `ST-${city.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(2, '0')}`,
        address: faker.location.streetAddress(),
        city,
        phone: faker.phone.number(),
        manager: faker.person.fullName(),
      },
    });
    stores.push(store);
  }

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.categories} categories & ${COUNTS.brands} brands...`);
  const categories = [];
  for (const name of CATEGORIES.slice(0, COUNTS.categories)) {
    categories.push(await prisma.category.create({
      data: { name, description: faker.commerce.productDescription() },
    }));
  }
  const brands = [];
  for (const name of BRAND_NAMES.slice(0, COUNTS.brands)) {
    brands.push(await prisma.brand.create({
      data: { name, country: pick(['India', 'India', 'India', 'USA', 'UK', 'Italy']) },
    }));
  }

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.suppliers} suppliers...`);
  const suppliers = [];
  for (let i = 0; i < COUNTS.suppliers; i++) {
    suppliers.push(await prisma.supplier.create({
      data: {
        name: faker.company.name() + ' Textiles',
        contactPerson: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),
        phone: faker.phone.number(),
        address: faker.location.streetAddress(),
        city: pick(indianCities),
        taxId: 'GSTIN' + faker.string.alphanumeric(11).toUpperCase(),
      },
    }));
  }

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.products} products...`);
  const products = [];
  for (let i = 0; i < COUNTS.products; i++) {
    const category = pick(categories);
    const brand = pick(brands);
    const garmentNames = GARMENT_DATA[category.name] || ['Apparel Item'];
    const cost = parseFloat(faker.commerce.price({ min: 200, max: 2500, dec: 0 }));
    const selling = Math.round(cost * (1.3 + Math.random() * 0.7));
    const sku = `SKU-${String(i + 1).padStart(5, '0')}`;
    products.push(await prisma.product.create({
      data: {
        sku,
        barcode: '890' + faker.string.numeric(10),
        name: `${brand.name} ${pick(garmentNames)} - ${pick(COLORS)}`,
        description: faker.commerce.productDescription(),
        brandId: brand.id,
        categoryId: category.id,
        gender: pick(GENDERS),
        color: pick(COLORS),
        size: pick(SIZES),
        costPrice: cost,
        sellingPrice: selling,
        taxRate: 5,
        imageUrl: pick(IMAGE_URLS),
        reorderLevel: faker.number.int({ min: 5, max: 20 }),
      },
    }));
  }

  // eslint-disable-next-line no-console
  console.log('Creating warehouse stock & store stock...');
  for (const p of products) {
    await prisma.warehouseStock.create({
      data: { warehouseId: warehouse.id, productId: p.id,
        quantity: faker.number.int({ min: 0, max: 200 }),
        damagedQty: faker.number.int({ min: 0, max: 5 }) },
    });
  }
  for (const s of stores) {
    const productSubset = faker.helpers.arrayElements(products, COUNTS.storeStockPerStore);
    for (const p of productSubset) {
      await prisma.storeStock.create({
        data: { storeId: s.id, productId: p.id, quantity: faker.number.int({ min: 0, max: 80 }) },
      });
    }
  }

  // eslint-disable-next-line no-console
  console.log('Seeding admin & users...');
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@garments.local';
  const adminPass = process.env.ADMIN_PASSWORD || 'Admin@123';
  const adminHash = await hashPassword(adminPass);
  const admin = await prisma.user.create({
    data: { email: adminEmail.toLowerCase(), passwordHash: adminHash, name: 'System Admin', role: 'ADMIN' },
  });

  const roleSamples = [
    { role: 'WAREHOUSE_MANAGER', count: 2, email: 'warehouse' },
    { role: 'STORE_MANAGER', count: 4, email: 'storemgr' },
    { role: 'CASHIER', count: 4, email: 'cashier' },
    { role: 'AUDITOR', count: 1, email: 'auditor' },
  ];
  const users = [admin];
  let idx = 0;
  for (const grp of roleSamples) {
    for (let i = 0; i < grp.count; i++) {
      const u = await prisma.user.create({
        data: {
          email: `${grp.email}${i + 1}@garments.local`,
          passwordHash: await hashPassword('Test@123'),
          name: faker.person.fullName(),
          role: grp.role,
          storeId: ['STORE_MANAGER', 'CASHIER'].includes(grp.role) ? stores[idx % stores.length].id : null,
        },
      });
      users.push(u);
      idx++;
    }
  }

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.purchases} purchases...`);
  for (let i = 0; i < COUNTS.purchases; i++) {
    const supplier = pick(suppliers);
    const itemCount = faker.number.int({ min: 2, max: 8 });
    const itemProducts = faker.helpers.arrayElements(products, itemCount);
    const items = itemProducts.map(p => {
      const qty = faker.number.int({ min: 10, max: 50 });
      const cp = Number(p.costPrice);
      return { productId: p.id, quantity: qty, costPrice: cp, lineTotal: qty * cp };
    });
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    await prisma.purchase.create({
      data: {
        code: 'PO-' + (Date.now() - i * 86400000).toString(36).toUpperCase(),
        supplierId: supplier.id, warehouseId: warehouse.id,
        status: pick(['ORDERED', 'RECEIVED', 'RECEIVED', 'RECEIVED']),
        subtotal, tax: 0, total: subtotal,
        createdById: admin.id, createdAt: faker.date.recent({ days: 90 }),
        items: { create: items },
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.transfers} transfers...`);
  for (let i = 0; i < COUNTS.transfers; i++) {
    const toStore = pick(stores);
    const itemCount = faker.number.int({ min: 1, max: 5 });
    const itemProducts = faker.helpers.arrayElements(products, itemCount);
    await prisma.stockTransfer.create({
      data: {
        code: 'TR-' + (Date.now() - i * 3600000).toString(36).toUpperCase(),
        fromWarehouseId: warehouse.id, toStoreId: toStore.id,
        status: pick(['DRAFT', 'REQUESTED', 'APPROVED', 'IN_TRANSIT', 'RECEIVED', 'RECEIVED', 'CANCELLED']),
        notes: faker.lorem.sentence(),
        createdById: admin.id,
        createdAt: faker.date.recent({ days: 60 }),
        items: { create: itemProducts.map(p => ({ productId: p.id, quantity: faker.number.int({ min: 1, max: 20 }) })) },
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log(`Creating ${COUNTS.sales} sales...`);
  for (let i = 0; i < COUNTS.sales; i++) {
    const store = pick(stores);
    const ss = await prisma.storeStock.findMany({
      where: { storeId: store.id, quantity: { gt: 0 } }, take: 30,
      include: { product: true },
    });
    if (ss.length === 0) continue;
    const chosen = faker.helpers.arrayElements(ss, Math.min(faker.number.int({ min: 1, max: 4 }), ss.length));
    const items = chosen.map(s => {
      const qty = Math.min(faker.number.int({ min: 1, max: 3 }), s.quantity);
      const price = Number(s.product.sellingPrice);
      return { productId: s.productId, quantity: qty, price, discount: 0, lineTotal: qty * price };
    });
    const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
    const discount = Math.random() < 0.3 ? Math.round(subtotal * 0.05) : 0;
    const tax = Math.round((subtotal - discount) * 0.05);
    const total = subtotal - discount + tax;
    await prisma.sale.create({
      data: {
        invoiceNo: 'INV-' + (Date.now() - i * 1000).toString(36).toUpperCase() + i,
        storeId: store.id,
        cashierId: pick(users.filter(u => u.role === 'CASHIER' || u.role === 'STORE_MANAGER'))?.id || admin.id,
        customerName: faker.person.fullName(),
        customerPhone: faker.phone.number(),
        subtotal, discount, tax, total,
        paymentMode: pick(['CASH', 'CARD', 'UPI', 'CARD', 'UPI']),
        createdAt: faker.date.recent({ days: 30 }),
        items: { create: items },
      },
    });
  }

  // eslint-disable-next-line no-console
  console.log('✓ Seed complete!');
  // eslint-disable-next-line no-console
  console.log(`Admin: ${adminEmail} / ${adminPass}`);
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
