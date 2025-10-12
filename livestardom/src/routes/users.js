const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { 
  getUserProfile, 
  updateProfile, 
  changePassword 
} = require('../controllers/user/userController');

// Profile Management Routes

// GET /api/users/profile - Lấy thông tin profile của user hiện tại
router.get('/profile', authenticateToken, getUserProfile);

// PUT /api/users/profile - Cập nhật profile của user hiện tại
router.put('/profile', authenticateToken, updateProfile);

// PUT /api/users/change-password - Đổi mật khẩu
router.put('/change-password', authenticateToken, changePassword);

module.exports = router;