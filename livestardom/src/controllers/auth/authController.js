const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { validationResult } = require("express-validator");
const User = require("../../models/User");

// Tạo JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });
};

// Đăng ký
const register = async (req, res) => {
  try {
    // Kiểm tra validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
        errors: errors.array(),
      });
    }

    const { username, email, password, displayName } = req.body;

    // Kiểm tra user đã tồn tại
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message:
          existingUser.email === email
            ? "Email đã được sử dụng"
            : "Username đã được sử dụng",
      });
    }

    // Tạo user mới (không hash password ở đây vì User model sẽ tự hash)
    const newUser = new User({
      username,
      email,
      password, // Để password thô, User model sẽ tự hash
      displayName: displayName || username,
    });

    await newUser.save();

    // Tạo token
    const token = generateToken(newUser._id);

    // Trả về thông tin user (không bao gồm password)
    const userResponse = {
      id: newUser._id,
      username: newUser.username,
      email: newUser.email,
      displayName: newUser.displayName,
      avatar: newUser.avatar,
      isStreamer: newUser.isStreamer,
      role: newUser.role,
    };

    res.status(201).json({
      success: true,
      message: "Đăng ký thành công",
      data: {
        user: userResponse,
        token,
      },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng ký",
      error: error.message,
    });
  }
};

// Đăng nhập
const login = async (req, res) => {
  try {
    // Kiểm tra validation errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: "Dữ liệu không hợp lệ",
        errors: errors.array(),
      });
    }

    const { login, password } = req.body; // login có thể là email hoặc username

    // Tìm user theo email hoặc username
    const user = await User.findOne({
      $or: [{ email: login.toLowerCase() }, { username: login }],
    }).select("+password"); // Bao gồm password để so sánh

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Email/Username hoặc mật khẩu không đúng",
      });
    }

    // Kiểm tra password
    console.log("Login:", login);
    console.log("Password from request:", password);
    console.log("Password length:", password.length);
    console.log("Password chars:", password.split('').map(c => c + '(' + c.charCodeAt(0) + ')').join(','));
    console.log("Stored password:", user.password);

    const isPasswordValid = await bcrypt.compare(password, user.password);
    console.log("Password comparison result:", isPasswordValid);
    
    // Test với password trim
    const trimmedPassword = password.trim();
    console.log("Trimmed password:", trimmedPassword);
    const isPasswordValidTrimmed = await bcrypt.compare(trimmedPassword, user.password);
    console.log("Trimmed password comparison result:", isPasswordValidTrimmed);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Email/Username hoặc mật khẩu không đúng",
      });
    }

    // Kiểm tra tài khoản có bị khóa không
    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Tài khoản đã bị khóa",
      });
    }

    // Cập nhật lastSeen
    user.lastSeen = new Date();
    await user.save();

    // Tạo token
    const token = generateToken(user._id);

    // Trả về thông tin user (không bao gồm password)
    const userResponse = {
      id: user._id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar,
      isStreamer: user.isStreamer,
      role: user.role,
      isVerified: user.isVerified,
    };

    res.status(200).json({
      success: true,
      message: "Đăng nhập thành công",
      data: {
        user: userResponse,
        token,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đăng nhập",
      error: error.message,
    });
  }
};

// Lấy thông tin user hiện tại (từ token)
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy user",
      });
    }

    const userResponse = {
      id: user._id,
      username: user.username,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar,
      bio: user.bio,
      isStreamer: user.isStreamer,
      role: user.role,
      isVerified: user.isVerified,
      followers: user.followers,
      following: user.following,
    };

    res.status(200).json({
      success: true,
      data: {
        user: userResponse,
      },
    });
  } catch (error) {
    console.error("GetMe error:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin user",
      error: error.message,
    });
  }
};

module.exports = {
  register,
  login,
  getMe,
};
