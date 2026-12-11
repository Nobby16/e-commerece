require('./setup');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');

let adminToken, customerToken, testProduct;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Product.deleteMany({});

  // Create admin
  const adminRes = await request(app).post('/api/auth/register').send({
    name: 'Test Admin',
    email: 'testadmin@test.com',
    password: 'Admin1234',
    confirmPassword: 'Admin1234',
  });
  // Force admin role
  await User.findByIdAndUpdate(adminRes.body.user._id, { role: 'admin' });
  const loginRes = await request(app).post('/api/auth/login').send({
    email: 'testadmin@test.com',
    password: 'Admin1234',
  });
  adminToken = loginRes.body.token;

  // Create customer
  const custRes = await request(app).post('/api/auth/register').send({
    name: 'Test Customer',
    email: 'testcustomer@test.com',
    password: 'Customer1234',
    confirmPassword: 'Customer1234',
  });
  customerToken = custRes.body.token;
});

afterAll(async () => {
  await User.deleteMany({});
  await Product.deleteMany({});
  await mongoose.connection.close();
});

describe('Health check', () => {
  it('GET /api/health returns 200', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});

describe('Product API', () => {
  it('GET /api/products — returns empty list initially', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.products).toEqual([]);
  });

  it('POST /api/products — rejects unauthenticated', async () => {
    const res = await request(app).post('/api/products').send({ name: 'x', price: 10, category: 'y' });
    expect(res.status).toBe(401);
  });

  it('POST /api/products — rejects customer role', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ name: 'x', price: 10, category: 'y' });
    expect(res.status).toBe(403);
  });

  it('POST /api/products — admin creates product', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Test Widget', price: 19.99, category: 'Electronics', stock: 10, description: 'A test widget' });
    expect(res.status).toBe(201);
    expect(res.body.product.name).toBe('Test Widget');
    testProduct = res.body.product;
  });

  it('POST /api/products — rejects negative price', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad', price: -5, category: 'X' });
    expect(res.status).toBe(400);
  });

  it('POST /api/products — rejects negative stock', async () => {
    const res = await request(app)
      .post('/api/products')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Bad', price: 5, category: 'X', stock: -1 });
    expect(res.status).toBe(400);
  });

  it('GET /api/products — lists active products', async () => {
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThan(0);
  });

  it('GET /api/products/:id — returns product', async () => {
    const res = await request(app).get(`/api/products/${testProduct._id}`);
    expect(res.status).toBe(200);
    expect(res.body.product._id).toBe(testProduct._id);
  });

  it('GET /api/products/:id — returns 404 for missing product', async () => {
    const res = await request(app).get('/api/products/000000000000000000000000');
    expect(res.status).toBe(404);
  });

  it('GET /api/products — filters by category', async () => {
    const res = await request(app).get('/api/products?category=Electronics');
    expect(res.status).toBe(200);
    expect(res.body.products.every((p) => p.category === 'Electronics')).toBe(true);
  });

  it('GET /api/products — search works', async () => {
    const res = await request(app).get('/api/products?search=Widget');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeGreaterThan(0);
  });

  it('GET /api/products — pagination works', async () => {
    const res = await request(app).get('/api/products?page=1&limit=1');
    expect(res.status).toBe(200);
    expect(res.body.products.length).toBeLessThanOrEqual(1);
    expect(res.body.pagination).toBeDefined();
  });

  it('PUT /api/products/:id — admin updates product', async () => {
    const res = await request(app)
      .put(`/api/products/${testProduct._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ price: 24.99, stock: 20 });
    expect(res.status).toBe(200);
    expect(res.body.product.price).toBe(24.99);
  });

  it('DELETE /api/products/:id — admin deactivates product', async () => {
    const res = await request(app)
      .delete(`/api/products/${testProduct._id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    // Product should no longer appear in public listing
    const listRes = await request(app).get('/api/products');
    expect(listRes.body.products.find((p) => p._id === testProduct._id)).toBeUndefined();
  });
});

describe('Auth API', () => {
  it('POST /api/auth/register — creates a new user', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'New User',
      email: 'newuser@test.com',
      password: 'NewPass123',
      confirmPassword: 'NewPass123',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('newuser@test.com');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('POST /api/auth/register — rejects duplicate email', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Dup',
      email: 'newuser@test.com',
      password: 'NewPass123',
      confirmPassword: 'NewPass123',
    });
    expect(res.status).toBe(409);
  });

  it('POST /api/auth/register — rejects weak password', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Test',
      email: 'weak@test.com',
      password: 'abc',
      confirmPassword: 'abc',
    });
    expect(res.status).toBe(400);
  });

  it('POST /api/auth/login — succeeds with valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'newuser@test.com',
      password: 'NewPass123',
    });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('POST /api/auth/login — rejects wrong password', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'newuser@test.com',
      password: 'WrongPassword',
    });
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me — returns user for valid token', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('testcustomer@test.com');
  });

  it('GET /api/auth/me — rejects unauthenticated', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('POST /api/auth/logout — clears cookie', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
  });

  it('PUT /api/users/me — customer cannot change their own role', async () => {
    const res = await request(app)
      .put('/api/users/me')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ role: 'admin' });
    // role should not change
    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${customerToken}`);
    expect(meRes.body.user.role).toBe('customer');
  });
});
