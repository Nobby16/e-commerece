const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getOrder,
  getAllOrders,
  updateOrderStatus,
  getOrderStats,
  shippingValidators,
} = require('../controllers/orderController');
const { protect, adminOnly } = require('../middleware/auth');

router.use(protect);

router.get('/my', getMyOrders);
router.get('/stats', adminOnly, getOrderStats);
router.get('/', adminOnly, getAllOrders);
router.post('/', shippingValidators, createOrder);
router.get('/:id', getOrder);
router.patch('/:id/status', adminOnly, updateOrderStatus);

module.exports = router;
