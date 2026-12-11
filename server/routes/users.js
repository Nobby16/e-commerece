const express = require('express');
const router = express.Router();
const { updateProfile, getUsers, updateProfileValidators } = require('../controllers/userController');
const { protect, adminOnly } = require('../middleware/auth');

router.put('/me', protect, updateProfileValidators, updateProfile);
router.get('/', protect, adminOnly, getUsers);

module.exports = router;
