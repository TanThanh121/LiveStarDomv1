const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const { 
  getUserProfile, 
  updateProfile, 
  changePassword,
  becomeStreamer,
  rotateStreamKey
} = require('../controllers/user/userController');
const { uploadAvatar } = require('../controllers/user/userController');

// Profile Management Routes

// GET /api/users/profile - Lấy thông tin profile của user hiện tại
router.get('/profile', authenticateToken, getUserProfile);

// PUT /api/users/profile - Cập nhật profile của user hiện tại
router.put('/profile', authenticateToken, updateProfile);

// PUT /api/users/change-password - Đổi mật khẩu
router.put('/change-password', authenticateToken, changePassword);

router.put('/streamer', authenticateToken, becomeStreamer);
router.post('/stream-key/rotate', authenticateToken, rotateStreamKey);
router.post('/avatar', authenticateToken, uploadAvatar);

module.exports = router;
