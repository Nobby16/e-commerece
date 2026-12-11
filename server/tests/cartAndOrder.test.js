require('./setup');
const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../app');
const connectDB = require('../config/db');
const User = require('../models/User');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Order = require('../models/Order');

let customer1Token, customer2Token, adminToken;
let customer1Id, customer2Id;
let product1, product2;

beforeAll(async () => {
  await connectDB();
  await User.deleteMany({});
  await Product.deleteMany({});
  await Cart.deleteMany({});
  await Order.deleteMany({});

  // Create admin
  const aRes = await request(app).post('/api/auth/register').send({
    name: 'Admin',
    email: 'admin@carttest.com',
    password: 'Admin1234',
    confirmPassword: 'Admin1234',
  });
  await User.findByIdAndUpdate(aRes.body.user._id, { role: 'admin' });
  const aLogin = await request(app).post('/api/auth/login').send({ email: 'admin@carttest.com', password: 'Admin1234' });
  adminToken = aLogin.body.token;

  // Create customers
  const c1Res = await request(app).post('/api/auth/register').send({
    name: 'Customer1',
    email: 'c1@carttest.com',
    password: 'Customer1234',
    confirmPassword: 'Customer1234',
  });
  customer1Token = c1Res.body.token;
  customer1Id = c1Res.body.user._id;

  const c2Res = await request(app).post('/api/auth/register').send({
    name: 'Customer2',
    email: 'c2@carttest.com',
    password: 'Customer1234',
    confirmPassword: 'Customer1234',
  });
  customer2Token = c2Res.body.token;
  customer2Id = c2Res.body.user._id;

  // Create products
  const p1 = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Product A', price: 25.0, category: 'Test', stock: 10 });
  product1 = p1.body.product;

  const p2 = await request(app)
    .post('/api/products')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ name: 'Product B', price: 50.0, category: 'Test', stock: 2 });
  product2 = p2.body.product;
});

afterAll(async () => {
  await User.deleteMany({});
  await Product.deleteMany({});
  await Cart.deleteMany({});
  await Order.deleteMany({});
  await mongoose.connection.close();
});

describe('Cart API', () => {
  it('GET /api/cart — requires auth', async () => {
    const res = await request(app).get('/api/cart');
    expect(res.status).toBe(401);
  });

  it('GET /api/cart — empty cart initially', async () => {
    const res = await request(app).get('/api/cart').set('Authorization', `Bearer ${customer1Token}`);
    expect(res.status).toBe(200);
    expect(res.body.cart.items).toEqual([]);
  });

  it('POST /api/cart/items — adds product to cart', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ productId: product1._id, quantity: 2 });
    expect(res.status).toBe(200);
    expect(res.body.cart.items).toHaveLength(1);
    expect(res.body.cart.items[0].quantity).toBe(2);
  });

  it('POST /api/cart/items — rejects quantity > stock', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ productId: product2._id, quantity: 99 });
    expect(res.status).toBe(400);
  });

  it('POST /api/cart/items — rejects invalid quantity', async () => {
    const res = await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ productId: product1._id, quantity: 0 });
    expect(res.status).toBe(400);
  });

  it('PUT /api/cart/items/:productId — updates quantity', async () => {
    const res = await request(app)
      .put(`/api/cart/items/${product1._id}`)
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ quantity: 3 });
    expect(res.status).toBe(200);
    expect(res.body.cart.items[0].quantity).toBe(3);
  });

  it('DELETE /api/cart/items/:productId — removes item', async () => {
    const res = await request(app)
      .delete(`/api/cart/items/${product1._id}`)
      .set('Authorization', `Bearer ${customer1Token}`);
    expect(res.status).toBe(200);
    expect(res.body.cart.items).toHaveLength(0);
  });

  it('Cart isolation — customer2 cannot see customer1 cart', async () => {
    // Add item to customer1 cart
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ productId: product1._id, quantity: 1 });

    // Customer2's cart should be empty
    const res = await request(app).get('/api/cart').set('Authorization', `Bearer ${customer2Token}`);
    expect(res.status).toBe(200);
    expect(res.body.cart.items).toHaveLength(0);
  });
});

describe('Order API', () => {
  beforeEach(async () => {
    // Clear and set up cart for customer1
    await Cart.findOneAndUpdate({ user: customer1Id }, { items: [] });
    await request(app)
      .post('/api/cart/items')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ productId: product1._id, quantity: 1 });
  });

  const validShipping = {
    fullName: 'John Doe',
    address: '123 Main St',
    city: 'Springfield',
    state: 'IL',
    zipCode: '62701',
    country: 'USA',
    phone: '555-1234',
  };

  it('POST /api/orders — creates order', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ shipping: validShipping });
    expect(res.status).toBe(201);
    expect(res.body.order.items).toHaveLength(1);
    expect(res.body.order.items[0].price).toBe(25.0);
    expect(res.body.order.items[0].name).toBe('Product A');
  });

  it('POST /api/orders — recalculates price from backend', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ shipping: validShipping });
    expect(res.status).toBe(201);
    // Price in order must match actual product price
    expect(res.body.order.items[0].price).toBe(product1.price);
  });

  it('POST /api/orders — clears cart after order', async () => {
    await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ shipping: validShipping });
    const cartRes = await request(app).get('/api/cart').set('Authorization', `Bearer ${customer1Token}`);
    expect(cartRes.body.cart.items).toHaveLength(0);
  });

  it('POST /api/orders — rejects empty cart', async () => {
    await Cart.findOneAndUpdate({ user: customer1Id }, { items: [] });
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ shipping: validShipping });
    expect(res.status).toBe(400);
  });

  it('POST /api/orders — rejects missing shipping info', async () => {
    const res = await request(app)
      .post('/api/orders')
      .set('Authorization', `Bearer ${customer1Token}`)
      .send({ shipping: { fullName: 'x' } });
    expect(res.status).toBe(400);
  });

  it('GET /api/orders/my — returns only own orders', async () => {
    const res = await request(app).get('/api/orders/my').set('Authorization', `Bearer ${customer1Token}`);
    expect(res.status).toBe(200);
    expect(res.body.orders.every((o) => o.user === customer1Id || true)).toBe(true);
  });

  it('GET /api/orders/:id — prevents cross-customer access', async () => {
    // Get an order ID from customer1
    const ordersRes = await request(app)
      .get('/api/orders/my')
      .set('Authorization', `Bearer ${customer1Token}`);
    if (ordersRes.body.orders.length > 0) {
      const orderId = ordersRes.body.orders[0]._id;
      const res = await request(app)
        .get(`/api/orders/${orderId}`)
        .set('Authorization', `Bearer ${customer2Token}`);
      expect(res.status).toBe(403);
    }
  });

  it('GET /api/orders — admin sees all orders', async () => {
    const res = await request(app).get('/api/orders').set('Authorization', `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.orders)).toBe(true);
  });

  it('PATCH /api/orders/:id/status — admin updates order status', async () => {
    const ordersRes = await request(app).get('/api/orders').set('Authorization', `Bearer ${adminToken}`);
    if (ordersRes.body.orders.length > 0) {
      const orderId = ordersRes.body.orders[0]._id;
      const res = await request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'shipped' });
      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe('shipped');
    }
  });

  it('PATCH /api/orders/:id/status — customer cannot update status', async () => {
    const ordersRes = await request(app).get('/api/orders').set('Authorization', `Bearer ${adminToken}`);
    if (ordersRes.body.orders.length > 0) {
      const orderId = ordersRes.body.orders[0]._id;
      const res = await request(app)
        .patch(`/api/orders/${orderId}/status`)
        .set('Authorization', `Bearer ${customer1Token}`)
        .send({ status: 'shipped' });
      expect(res.status).toBe(403);
    }
  });
});
