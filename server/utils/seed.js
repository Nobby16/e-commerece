/**
 * Seed script — creates an admin user and sample products.
 * Run: node utils/seed.js
 *
 * Set MONGODB_URI in your environment or .env before running.
 */
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Product = require('../models/Product');

const ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL || 'admin@shopwave.com';
const ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD || 'Admin1234!';
const ADMIN_NAME = 'Shop Admin';

const sampleProducts = [
  {
    name: 'Wireless Noise-Cancelling Headphones',
    description: 'Premium over-ear headphones with active noise cancellation, 30-hour battery life, and crystal-clear sound.',
    price: 79.99,
    category: 'Electronics',
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80'],
    stock: 50,
    sku: 'ELEC-001',
    isActive: true,
    featured: true,
  },
  {
    name: 'Ergonomic Office Chair',
    description: 'Adjustable lumbar support, breathable mesh back, and customizable armrests for all-day comfort.',
    price: 249.99,
    category: 'Furniture',
    images: ['https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?w=600&q=80'],
    stock: 20,
    sku: 'FURN-001',
    isActive: true,
    featured: true,
  },
  {
    name: 'Stainless Steel Water Bottle',
    description: 'Double-wall vacuum insulated, keeps drinks cold 24h or hot 12h. BPA-free, 32oz capacity.',
    price: 24.99,
    category: 'Kitchen',
    images: ['https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&q=80'],
    stock: 150,
    sku: 'KITCH-001',
    isActive: true,
    featured: false,
  },
  {
    name: 'Running Shoes Pro',
    description: 'Lightweight, breathable running shoes with responsive cushioning and durable rubber outsole.',
    price: 89.99,
    category: 'Footwear',
    images: ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80'],
    stock: 75,
    sku: 'FOOT-001',
    isActive: true,
    featured: true,
  },
  {
    name: 'Portable Bluetooth Speaker',
    description: '360° surround sound, waterproof IPX7, 12-hour playtime. Perfect for outdoors.',
    price: 49.99,
    category: 'Electronics',
    images: ['https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=600&q=80'],
    stock: 60,
    sku: 'ELEC-002',
    isActive: true,
    featured: true,
  },
  {
    name: 'Classic Leather Wallet',
    description: 'Slim bifold genuine leather wallet with RFID blocking and 6 card slots.',
    price: 34.99,
    category: 'Accessories',
    images: ['https://images.unsplash.com/photo-1627123424574-724758594e93?w=600&q=80'],
    stock: 100,
    sku: 'ACC-001',
    isActive: true,
    featured: false,
  },
  {
    name: 'Mechanical Keyboard',
    description: 'TKL layout, Cherry MX Blue switches, full RGB backlit, USB-C, aluminum body.',
    price: 119.99,
    category: 'Electronics',
    images: ['https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?w=600&q=80'],
    stock: 35,
    sku: 'ELEC-003',
    isActive: true,
    featured: false,
  },
  {
    name: 'Yoga Mat Premium',
    description: 'Non-slip, eco-friendly TPE material, 6mm thick for joint support and balance.',
    price: 39.99,
    category: 'Sports',
    images: ['https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=600&q=80'],
    stock: 90,
    sku: 'SPORT-001',
    isActive: true,
    featured: false,
  },
  {
    name: 'Ceramic Coffee Mug Set',
    description: 'Set of 4 handcrafted ceramic mugs, 12oz, dishwasher safe, elegant matte finish.',
    price: 29.99,
    category: 'Kitchen',
    images: ['https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=600&q=80'],
    stock: 45,
    sku: 'KITCH-002',
    isActive: true,
    featured: false,
  },
  {
    name: 'Minimalist Backpack',
    description: 'Water-resistant 20L backpack with laptop compartment, USB charging port, and ergonomic straps.',
    price: 59.99,
    category: 'Accessories',
    images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&q=80'],
    stock: 55,
    sku: 'ACC-002',
    isActive: true,
    featured: true,
  },
  {
    name: 'Smart LED Desk Lamp',
    description: 'Touch-dimmable, 5 color temperatures, USB charging port, flexible gooseneck arm.',
    price: 44.99,
    category: 'Electronics',
    images: ['https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=600&q=80'],
    stock: 40,
    sku: 'ELEC-004',
    isActive: true,
    featured: false,
  },
  {
    name: 'Cast Iron Skillet 12"',
    description: 'Pre-seasoned, oven-safe to 500°F, compatible with all cooktops including induction.',
    price: 34.99,
    category: 'Kitchen',
    images: ['https://images.unsplash.com/photo-1618886187240-f3db7e4e5a59?w=600&q=80'],
    stock: 30,
    sku: 'KITCH-003',
    isActive: true,
    featured: false,
  },
];

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set. Please configure your .env file.');
    process.exit(1);
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');

  // Create or update admin
  let admin = await User.findOne({ email: ADMIN_EMAIL });
  if (!admin) {
    admin = await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      passwordHash: ADMIN_PASSWORD,
      role: 'admin',
    });
    console.log(`Admin created: ${ADMIN_EMAIL}`);
  } else {
    console.log(`Admin already exists: ${ADMIN_EMAIL}`);
  }

  // Seed products (skip if SKU exists)
  let created = 0;
  for (const p of sampleProducts) {
    const exists = await Product.findOne({ sku: p.sku });
    if (!exists) {
      await Product.create(p);
      created++;
    }
  }
  console.log(`${created} products created (${sampleProducts.length - created} already existed).`);

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seed error:', err.message);
  process.exit(1);
});
