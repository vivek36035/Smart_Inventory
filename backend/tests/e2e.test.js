/**
 * End-to-End Integration Test Suite for Smart Inventory & Business Management System
 * Covers Auth, Single-Admin Lock, Role Permissions, Categories, Products, Suppliers,
 * Purchases, Cash-Only POS Billing, Invoices, Stock Calculations, Expenses, Staff Management,
 * Dashboard KPIs, and Profit Reports against an isolated test MongoDB database.
 */
const { spawn } = require('child_process');
const path = require('path');
const mongoose = require('mongoose');

const BACKEND_DIR = path.resolve(__dirname, '..');
const TEST_DB_URI = process.env.TEST_MONGO_URI || 'mongodb://localhost:27017/smart_inventory_e2e_test';
const PORT = 5075;
const BASE_URL = `http://127.0.0.1:${PORT}/api`;

const assert = (condition, message) => {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
};

async function runE2E() {
  const srv = spawn('node', ['server.js'], {
    cwd: BACKEND_DIR,
    env: {
      ...process.env,
      PORT: String(PORT),
      MONGO_URI: TEST_DB_URI,
      JWT_SECRET: 'e2e_test_jwt_secret_key_for_verification',
      NODE_ENV: 'test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  srv.stderr.on('data', (d) => process.stderr.write(d));

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Backend startup timeout')), 12000);
    srv.stdout.on('data', (d) => {
      const txt = d.toString();
      if (txt.includes('Server running')) {
        clearTimeout(timer);
        resolve();
      }
    });
  });

  let passed = 0;
  const pass = (label) => {
    passed += 1;
    console.log(`PASS [${passed}]: ${label}`);
  };

  try {
    // 1. Health Check
    let res = await fetch(`${BASE_URL}/health`);
    let data = await res.json();
    assert(res.status === 200 && data.database.status === 'connected', 'Health check failed');
    pass('Health endpoint reports MongoDB connected');

    // 2. First-time Admin Registration & Single-Admin Lock
    res = await fetch(`${BASE_URL}/auth/setup-status`);
    assert((await res.json()).adminExists === false, 'Expected adminExists=false initially');

    res = await fetch(`${BASE_URL}/auth/register-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Store Owner',
        email: 'owner@store.com',
        password: 'password123',
        businessName: 'FreshMart Store',
        businessAddress: '101 Market Street',
        mobileNumber: '9876543210',
      }),
    });
    data = await res.json();
    assert(res.status === 201 && data.user.role === 'ADMIN' && data.token, 'Admin registration failed');
    const adminToken = data.token;

    res = await fetch(`${BASE_URL}/auth/register-admin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Rogue Admin',
        email: 'rogue@store.com',
        password: 'password123',
      }),
    });
    assert(res.status === 403, 'Second Admin registration must be blocked (403)');
    pass('Admin registered and second Admin registration blocked (403)');

    // 3. Staff Creation, Login, Deactivation, Reactivation, Password Reset
    res = await fetch(`${BASE_URL}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        fullName: 'Cashier One',
        email: 'cashier@store.com',
        mobileNumber: '9876500000',
        password: 'staffpass123',
      }),
    });
    data = await res.json();
    assert(res.status === 201 && data.staff.role === 'STAFF', 'Staff creation failed');
    const staffId = data.staff._id;

    res = await fetch(`${BASE_URL}/users/${staffId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert(res.status === 200, 'Staff deactivation failed');

    res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cashier@store.com', password: 'staffpass123' }),
    });
    assert(res.status === 403, 'Deactivated staff login must return 403');

    await fetch(`${BASE_URL}/users/${staffId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: true }),
    });
    await fetch(`${BASE_URL}/users/${staffId}/reset-password`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ newPassword: 'newstaffpass123' }),
    });

    res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cashier@store.com', password: 'newstaffpass123' }),
    });
    const staffToken = (await res.json()).token;
    assert(res.status === 200 && staffToken, 'Staff login after password reset failed');
    pass('Staff creation, deactivation block, reactivation, and password reset verified');

    // 4. Categories & Products + Safe Delete + Unique SKU + Staff Permissions
    res = await fetch(`${BASE_URL}/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ name: 'Groceries', description: 'Daily essentials' }),
    });
    const catId = (await res.json()).category._id;

    res = await fetch(`${BASE_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Sugar',
        sku: 'SUG-1KG',
        category: catId,
        purchasePrice: 35,
        sellingPrice: 50,
        stock: 20,
        minStockLevel: 10,
        unit: 'kg',
      }),
    });
    const prodId = (await res.json()).product._id;
    assert(res.status === 201, 'Product creation failed');

    res = await fetch(`${BASE_URL}/categories/${catId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 400, 'Category safe delete must fail when products exist');

    res = await fetch(`${BASE_URL}/products/${prodId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    assert(res.status === 403, 'Staff must be blocked from deleting products');
    pass('Category safe delete, product CRUD, and Staff permissions verified');

    // 5. Suppliers & Purchases (Stock Increase + Idempotency)
    res = await fetch(`${BASE_URL}/suppliers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ supplierName: 'ABC Wholesale', phone: '9123456789' }),
    });
    const supId = (await res.json()).supplier._id;

    const purKey = 'e2e_pur_1';
    res = await fetch(`${BASE_URL}/purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        supplier: supId,
        purchaseInvoiceNumber: 'PUR-E2E-1',
        additionalCharges: 100,
        idempotencyKey: purKey,
        items: [{ product: prodId, quantity: 30, purchasePrice: 35 }],
      }),
    });
    data = await res.json();
    assert(
      res.status === 201 && data.purchase.subtotal === 1050 && data.purchase.totalAmount === 1150,
      'Purchase creation failed'
    );

    res = await fetch(`${BASE_URL}/purchases`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        supplier: supId,
        purchaseInvoiceNumber: 'PUR-E2E-DUP',
        idempotencyKey: purKey,
        items: [{ product: prodId, quantity: 30, purchasePrice: 35 }],
      }),
    });
    assert(res.status === 409, 'Duplicate purchase idempotencyKey must return 409');

    res = await fetch(`${BASE_URL}/products/${prodId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert((await res.json()).product.stock === 50, 'Stock should be 20 + 30 = 50');
    pass('Supplier & Purchase stock increase (20 -> 50) and duplicate prevention verified');

    // 6. Cash-Only POS Billing, Oversell Prevention, Invoice, and Controlled Cancellation
    res = await fetch(`${BASE_URL}/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        items: [{ product: prodId, quantity: 1 }],
        paymentMethod: 'CARD',
      }),
    });
    assert(res.status === 400, 'Non-CASH payment must be rejected');

    res = await fetch(`${BASE_URL}/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ items: [{ product: prodId, quantity: 51 }] }),
    });
    assert(res.status === 400, 'Selling more than stock=50 must be rejected');

    // Staff sells 45 kg @ 50 = 2250 -> stock becomes 5 (triggers Low Stock <= 10!)
    res = await fetch(`${BASE_URL}/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({
        items: [{ product: prodId, quantity: 45 }],
        customerName: 'Walk-in Buyer',
        idempotencyKey: 'e2e_sale_1',
      }),
    });
    data = await res.json();
    assert(
      res.status === 201 && data.sale.paymentMethod === 'CASH' && data.sale.finalAmount === 2250,
      'Cash sale failed'
    );
    const sale1Id = data.sale._id;

    // Fetch printable invoice & verify shop info
    res = await fetch(`${BASE_URL}/sales/${sale1Id}`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    data = await res.json();
    assert(
      res.status === 200 &&
        data.shopInfo.businessName === 'FreshMart Store' &&
        data.sale.paymentMethod === 'CASH',
      'Invoice lookup failed'
    );

    // Create a 2nd small sale (qty 2) and cancel it to verify stock restoration
    res = await fetch(`${BASE_URL}/sales`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ items: [{ product: prodId, quantity: 2 }] }),
    });
    const sale2Id = (await res.json()).sale._id;

    res = await fetch(`${BASE_URL}/sales/${sale2Id}/cancel`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ reason: 'Test cancel' }),
    });
    assert(res.status === 200, 'Sale cancellation failed');

    res = await fetch(`${BASE_URL}/products/${prodId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert((await res.json()).product.stock === 5, 'Stock should be restored to 5 after cancelling sale2');
    pass('Cash-Only POS, oversell block, invoice generation, and sale cancellation stock restore verified');

    // 7. Expenses, Historical Profit & Admin Dashboard / Reports
    res = await fetch(`${BASE_URL}/expenses`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ title: 'Rent', category: 'Shop Rent', amount: 250 }),
    });
    assert(res.status === 201, 'Expense creation failed');

    // Revenue = 2250, COGS = 45 * 35 = 1575, Gross Profit = 675, Expense = 250, Net Profit = 425
    res = await fetch(`${BASE_URL}/dashboard/admin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    data = await res.json();
    assert(
      res.status === 200 &&
        data.kpis.totalRevenue === 2250 &&
        data.kpis.totalCogs === 1575 &&
        data.kpis.grossProfit === 675 &&
        data.kpis.estimatedProfit === 425 &&
        data.kpis.lowStockCount === 1,
      `Dashboard profit/stock mismatch: ${JSON.stringify(data.kpis)}`
    );

    res = await fetch(`${BASE_URL}/reports/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    data = await res.json();
    assert(
      res.status === 200 && data.profitReport.estimatedNetProfit === 425,
      'Reports profit mismatch'
    );
    pass('Expenses, historical COGS profit (Rev=2250, COGS=1575, Gross=675, Net=425), and Reports verified');

    console.log(`\nALL ${passed} E2E TEST SUITES PASSED SUCCESSFULLY!`);
  } finally {
    srv.kill();
    await mongoose.connect(TEST_DB_URI);
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
    console.log('Isolated E2E test database cleaned up.');
  }
}

runE2E()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('E2E TEST FAILURE:', err);
    process.exit(1);
  });
