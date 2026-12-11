const { validationResult, body } = require('express-validator');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// POST /api/orders
const createOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  let sessionUsed = false;

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ success: false, message: errors.array()[0].msg });
    }

    const { shipping, notes } = req.body;

    // Get cart
    const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty.' });
    }

    // Validate all items
    const orderItems = [];
    let subtotal = 0;

    for (const item of cart.items) {
      const product = item.product;
      if (!product || !product.isActive) {
        return res.status(400).json({ success: false, message: `A product in your cart is no longer available.` });
      }
      if (item.quantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for "${product.name}". Available: ${product.stock}, requested: ${item.quantity}.`,
        });
      }
      const lineSubtotal = product.price * item.quantity;
      subtotal += lineSubtotal;
      orderItems.push({
        product: product._id,
        name: product.name,
        image: product.images && product.images[0] ? product.images[0] : '',
        price: product.price,
        quantity: item.quantity,
        subtotal: lineSubtotal,
      });
    }

    // Calculate shipping (free over $100, $9.99 otherwise)
    const shippingCost = subtotal >= 100 ? 0 : 9.99;
    const total = subtotal + shippingCost;

    // Try to use a transaction (requires replica set); fallback to non-transactional
    try {
      session.startTransaction();
      sessionUsed = true;
    } catch (_) {
      sessionUsed = false;
    }

    // Deduct stock
    for (const item of cart.items) {
      const result = await Product.findOneAndUpdate(
        { _id: item.product._id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        sessionUsed ? { session } : {}
      );
      if (!result) {
        if (sessionUsed) await session.abortTransaction();
        return res.status(409).json({ success: false, message: `Insufficient stock for "${item.product.name}". Please update your cart.` });
      }
    }

    // Create order
    const [order] = await Order.create(
      [
        {
          user: req.user._id,
          items: orderItems,
          shipping,
          subtotal,
          shippingCost,
          total,
          paymentStatus: 'pending',
          status: 'pending',
          paymentMethod: 'demo',
          notes: notes || '',
          statusHistory: [{ status: 'pending', changedBy: req.user._id }],
        },
      ],
      sessionUsed ? { session } : {}
    );

    // Clear cart
    await Cart.findOneAndUpdate(
      { user: req.user._id },
      { items: [] },
      sessionUsed ? { session } : {}
    );

    if (sessionUsed) await session.commitTransaction();

    // Mark order payment as 'paid' in demo mode immediately (honest demo)
    order.paymentStatus = 'paid';
    order.status = 'processing';
    await order.save();

    res.status(201).json({ success: true, order });
  } catch (err) {
    if (sessionUsed) {
      try { await session.abortTransaction(); } catch (_) {}
    }
    next(err);
  } finally {
    session.endSession();
  }
};

// GET /api/orders/my
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.json({ success: true, orders });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/:id
const getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Authorization: customer can only see their own, admin can see all
    if (req.user.role !== 'admin' && order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied.' });
    }

    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders (admin)
const getAllOrders = async (req, res, next) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));

    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { orderNumber: { $regex: search, $options: 'i' } },
      ];
    }

    const total = await Order.countDocuments(filter);
    const orders = await Order.find(filter)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    res.json({
      success: true,
      orders,
      pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
    });
  } catch (err) {
    next(err);
  }
};

// PATCH /api/orders/:id/status (admin)
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });

    // Cannot change status of already delivered orders
    if (order.status === 'delivered' && status !== 'delivered') {
      return res.status(400).json({ success: false, message: 'Cannot change status of a delivered order.' });
    }

    order.status = status;
    order.statusHistory.push({ status, changedBy: req.user._id });

    // Handle cancellation: restore stock
    if (status === 'cancelled' && order.status !== 'cancelled') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
      }
    }

    await order.save();
    res.json({ success: true, order });
  } catch (err) {
    next(err);
  }
};

// GET /api/orders/stats (admin)
const getOrderStats = async (req, res, next) => {
  try {
    const [totalOrders, revenueResult, pendingOrders, processingOrders] = await Promise.all([
      Order.countDocuments(),
      Order.aggregate([
        { $match: { paymentStatus: 'paid' } },
        { $group: { _id: null, total: { $sum: '$total' } } },
      ]),
      Order.countDocuments({ status: 'pending' }),
      Order.countDocuments({ status: 'processing' }),
    ]);

    const totalRevenue = revenueResult[0]?.total || 0;

    res.json({
      success: true,
      stats: { totalOrders, totalRevenue, pendingOrders, processingOrders },
    });
  } catch (err) {
    next(err);
  }
};

const shippingValidators = [
  body('shipping.fullName').trim().notEmpty().withMessage('Full name is required'),
  body('shipping.address').trim().notEmpty().withMessage('Address is required'),
  body('shipping.city').trim().notEmpty().withMessage('City is required'),
  body('shipping.state').trim().notEmpty().withMessage('State is required'),
  body('shipping.zipCode').trim().notEmpty().withMessage('ZIP code is required'),
  body('shipping.country').trim().notEmpty().withMessage('Country is required'),
];

module.exports = { createOrder, getMyOrders, getOrder, getAllOrders, updateOrderStatus, getOrderStats, shippingValidators };
