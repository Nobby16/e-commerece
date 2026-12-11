const Cart = require('../models/Cart');
const Product = require('../models/Product');

// GET /api/cart
const getCart = async (req, res, next) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id }).populate('items.product');

    if (!cart) {
      cart = { user: req.user._id, items: [], subtotal: 0 };
      return res.json({ success: true, cart: { items: [], subtotal: 0 } });
    }

    // Filter out inactive/deleted products and calculate subtotal
    const validItems = [];
    let subtotal = 0;
    for (const item of cart.items) {
      if (item.product && item.product.isActive) {
        const lineSubtotal = item.product.price * item.quantity;
        subtotal += lineSubtotal;
        validItems.push({
          product: item.product,
          quantity: item.quantity,
          subtotal: lineSubtotal,
        });
      }
    }

    res.json({ success: true, cart: { items: validItems, subtotal } });
  } catch (err) {
    next(err);
  }
};

// POST /api/cart/items
const addToCart = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body;
    const qty = parseInt(quantity);

    if (!productId) return res.status(400).json({ success: false, message: 'productId is required.' });
    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive integer.' });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found or unavailable.' });
    }

    let cart = await Cart.findOne({ user: req.user._id });
    if (!cart) cart = new Cart({ user: req.user._id, items: [] });

    const existingIdx = cart.items.findIndex((i) => i.product.toString() === productId);

    if (existingIdx >= 0) {
      const newQty = cart.items[existingIdx].quantity + qty;
      if (newQty > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} units available. You already have ${cart.items[existingIdx].quantity} in your cart.`,
        });
      }
      cart.items[existingIdx].quantity = newQty;
    } else {
      if (qty > product.stock) {
        return res.status(400).json({ success: false, message: `Only ${product.stock} units available.` });
      }
      cart.items.push({ product: productId, quantity: qty });
    }

    await cart.save();
    await cart.populate('items.product');

    const responseItems = cart.items.map((item) => ({
      product: item.product,
      quantity: item.quantity,
      subtotal: item.product.price * item.quantity,
    }));
    const subtotal = responseItems.reduce((s, i) => s + i.subtotal, 0);

    res.json({ success: true, message: 'Item added to cart.', cart: { items: responseItems, subtotal } });
  } catch (err) {
    next(err);
  }
};

// PUT /api/cart/items/:productId
const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;
    const qty = parseInt(quantity);

    if (!Number.isInteger(qty) || qty < 1) {
      return res.status(400).json({ success: false, message: 'Quantity must be a positive integer.' });
    }

    const product = await Product.findById(productId);
    if (!product || !product.isActive) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    if (qty > product.stock) {
      return res.status(400).json({ success: false, message: `Only ${product.stock} units available.` });
    }

    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found.' });

    const item = cart.items.find((i) => i.product.toString() === productId);
    if (!item) return res.status(404).json({ success: false, message: 'Item not in cart.' });

    item.quantity = qty;
    await cart.save();
    await cart.populate('items.product');

    const responseItems = cart.items
      .filter((i) => i.product && i.product.isActive)
      .map((i) => ({ product: i.product, quantity: i.quantity, subtotal: i.product.price * i.quantity }));
    const subtotal = responseItems.reduce((s, i) => s + i.subtotal, 0);

    res.json({ success: true, cart: { items: responseItems, subtotal } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart/items/:productId
const removeCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const cart = await Cart.findOne({ user: req.user._id });
    if (!cart) return res.status(404).json({ success: false, message: 'Cart not found.' });

    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();
    await cart.populate('items.product');

    const responseItems = cart.items
      .filter((i) => i.product && i.product.isActive)
      .map((i) => ({ product: i.product, quantity: i.quantity, subtotal: i.product.price * i.quantity }));
    const subtotal = responseItems.reduce((s, i) => s + i.subtotal, 0);

    res.json({ success: true, message: 'Item removed.', cart: { items: responseItems, subtotal } });
  } catch (err) {
    next(err);
  }
};

// DELETE /api/cart
const clearCart = async (req, res, next) => {
  try {
    await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    res.json({ success: true, message: 'Cart cleared.', cart: { items: [], subtotal: 0 } });
  } catch (err) {
    next(err);
  }
};

module.exports = { getCart, addToCart, updateCartItem, removeCartItem, clearCart };
