const User = require("../../models/User");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const path = require("path");
const { uploadAvatar } = require("../../middleware/upload");
const fs = require("fs");

// Lấy thông tin profile của user hiện tại
const getUserProfile = async (req, res) => {
  try {
    // req.user đã được set từ middleware authenticateToken
    const user = await User.findById(req.userId).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy user",
      });
    }

    res.status(200).json({
      success: true,
      message: "Lấy thông tin profile thành công",
      data: {
        user: {
          _id: user._id,
          username: user.username,
          email: user.email,
          displayName: user.displayName,
          bio: user.bio,
          avatar: user.avatar,
          isStreamer: user.isStreamer,
          streamKey: user.streamKey,
          followers: user.followers,
          following: user.following,
          totalViews: user.totalViews,
          totalStreams: user.totalStreams,
          createdAt: user.createdAt,
          lastSeen: user.lastSeen,
          isActive: user.isActive,
        },
      },
    });
  } catch (error) {
    console.error("Lỗi khi lấy profile:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi lấy thông tin profile",
    });
  }
};

// Cập nhật profile của user
const updateProfile = async (req, res) => {
  try {
    const { displayName, bio, avatar } = req.body;
    const userId = req.userId;

    // Validate input
    const updateData = {};

    if (displayName !== undefined) {
      if (displayName.trim().length < 1 || displayName.trim().length > 50) {
        return res.status(400).json({
          success: false,
          message: "Tên hiển thị phải từ 1-50 ký tự",
        });
      }
      updateData.displayName = displayName.trim();
    }

    if (bio !== undefined) {
      if (bio.length > 500) {
        return res.status(400).json({
          success: false,
          message: "Bio không được vượt quá 500 ký tự",
        });
      }
      updateData.bio = bio;
    }

    if (avatar !== undefined) {
      // Validate URL format (basic)
      const urlRegex =
        /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/;
      if (avatar && !urlRegex.test(avatar)) {
        return res.status(400).json({
          success: false,
          message: "URL avatar không hợp lệ",
        });
      }
      updateData.avatar = avatar;
    }

    // Cập nhật user
    const updatedUser = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy user",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật profile thành công",
      data: {
        user: {
          _id: updatedUser._id,
          username: updatedUser.username,
          email: updatedUser.email,
          displayName: updatedUser.displayName,
          bio: updatedUser.bio,
          avatar: updatedUser.avatar,
          isStreamer: updatedUser.isStreamer,
          followers: updatedUser.followers,
          following: updatedUser.following,
          totalViews: updatedUser.totalViews,
          totalStreams: updatedUser.totalStreams,
          createdAt: updatedUser.createdAt,
          lastSeen: updatedUser.lastSeen,
        },
      },
    });
  } catch (error) {
    console.error("Lỗi khi cập nhật profile:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi cập nhật profile",
    });
  }
};

// Đổi mật khẩu
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const userId = req.userId;

    // Validate input
    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp mật khẩu hiện tại và mật khẩu mới",
      });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải có ít nhất 6 ký tự",
      });
    }

    // Lấy user với password để so sánh
    const user = await User.findById(userId).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy user",
      });
    }

    // Kiểm tra mật khẩu hiện tại
    const isCurrentPasswordValid = await bcrypt.compare(
      currentPassword,
      user.password
    );
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu hiện tại không đúng",
      });
    }

    // Kiểm tra mật khẩu mới không trùng với mật khẩu cũ
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      return res.status(400).json({
        success: false,
        message: "Mật khẩu mới phải khác mật khẩu hiện tại",
      });
    }

    // Cập nhật mật khẩu mới (pre-save hook sẽ tự động hash)
    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    console.error("Lỗi khi đổi mật khẩu:", error);
    res.status(500).json({
      success: false,
      message: "Lỗi server khi đổi mật khẩu",
    });
  }
};

module.exports = {
  getUserProfile,
  updateProfile,
  changePassword,
};

async function becomeStreamer(req, res) {
  try {
    const user = await User.findById(req.userId);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy user" });
    user.isStreamer = true;
    if (!user.streamKey)
      user.streamKey = crypto.randomBytes(20).toString("hex");
    await user.save();
    res.json({
      success: true,
      data: { streamKey: user.streamKey, isStreamer: user.isStreamer },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
}

async function rotateStreamKey(req, res) {
  try {
    const user = await User.findById(req.userId);
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy user" });
    if (!user.isStreamer)
      return res
        .status(400)
        .json({ success: false, message: "User chưa là streamer" });
    user.streamKey = crypto.randomBytes(20).toString("hex");
    await user.save();
    res.json({ success: true, data: { streamKey: user.streamKey } });
  } catch (error) {
    res.status(500).json({ success: false, message: "Lỗi server" });
  }
}

module.exports.becomeStreamer = becomeStreamer;
module.exports.rotateStreamKey = rotateStreamKey;

async function uploadAvatarHandler(req, res) {
  uploadAvatar(req, res, async function (err) {
    if (err) return res.status(400).json({ success: false, message: err.message });
    try {
      if (!req.file) return res.status(400).json({ success: false, message: "Không có file" });
      const relative = `/uploads/avatars/${req.file.filename}`;
      const user = await User.findByIdAndUpdate(req.userId, { avatar: relative }, { new: true }).select("-password");
      if (!user) return res.status(404).json({ success: false, message: "Không tìm thấy user" });
      res.json({ success: true, data: { avatar: user.avatar } });
    } catch (e) {
      res.status(500).json({ success: false, message: "Lỗi server" });
    }
  });
}

module.exports.uploadAvatar = uploadAvatarHandler;
