const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getAdminProducts,
  getCategories,
  productValidators,
  updateProductValidators,
} = require('../controllers/productController');
const { protect, adminOnly } = require('../middleware/auth');

// Public routes
router.get('/categories', getCategories);
router.get('/', getProducts);
router.get('/admin/all', protect, adminOnly, getAdminProducts);
router.get('/:id', getProduct);

// Admin routes
router.post('/', protect, adminOnly, productValidators, createProduct);
router.put('/:id', protect, adminOnly, updateProductValidators, updateProduct);
router.delete('/:id', protect, adminOnly, deleteProduct);

module.exports = router;
