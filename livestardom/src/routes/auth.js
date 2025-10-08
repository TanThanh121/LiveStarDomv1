const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe } = require('../controllers/auth/authController');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Validation rules cho đăng ký
const registerValidation = [
  body('username')
    .isLength({ min: 3, max: 30 })
    .withMessage('Username phải có từ 3-30 ký tự')
    .matches(/^[a-zA-Z0-9_]+$/)
    .withMessage('Username chỉ được chứa chữ cái, số và dấu gạch dưới'),
  
  body('email')
    .isEmail()
    .withMessage('Email không hợp lệ')
    .normalizeEmail(),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password phải có ít nhất 6 ký tự'),
  
  body('displayName')
    .optional()
    .isLength({ max: 50 })
    .withMessage('Display name không được vượt quá 50 ký tự')
    .trim()
];

// Validation rules cho đăng nhập
const loginValidation = [
  body('login')
    .notEmpty()
    .withMessage('Email hoặc username là bắt buộc')
    .trim(),
  
  body('password')
    .notEmpty()
    .withMessage('Password là bắt buộc')
];

// Routes
// POST /api/auth/register - Đăng ký
router.post('/register', registerValidation, register);

// POST /api/auth/login - Đăng nhập
router.post('/login', loginValidation, login);

// GET /api/auth/me - Lấy thông tin user hiện tại (cần token)
router.get('/me', authenticateToken, getMe);

module.exports = router;