const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "Username là bắt buộc"],
      unique: true,
      minlength: [3, "Username phải có ít nhất 3 ký tự"],
      maxlength: [30, "Username không được vượt quá 30 ký tự"], // Tăng giới hạn từ 20 lên 30
      match: [
        /^[a-zA-Z0-9_]+$/,
        "Username chỉ được chứa chữ cái, số và dấu gạch dưới",
      ],
    },
    email: {
      type: String,
      required: [true, "Email là bắt buộc"],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Email không hợp lệ"],
    },
    password: {
      type: String,
      required: [true, "Password là bắt buộc"],
      minlength: [6, "Password phải có ít nhất 6 ký tự"],
      select: false, // Không trả về password khi query
    },
    displayName: {
      type: String,
      required: [true, "Display name là bắt buộc"],
      trim: true,
      maxlength: [50, "Display name không được vượt quá 50 ký tự"],
    },
    avatar: {
      type: String,
      default: "default-avatar.png",
    },
    bio: {
      type: String,
      maxlength: [500, "Bio không được vượt quá 500 ký tự"],
      default: "",
    },
    isStreamer: {
      type: Boolean,
      default: false,
    },
    streamKey: {
      type: String,
      unique: true,
      sparse: true, // Cho phép null/undefined
    },
    isLive: {
      type: Boolean,
      default: false,
    },
    followers: {
      type: Number,
      default: 0,
    },
    following: {
      type: Number,
      default: 0,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    role: {
      type: String,
      enum: ["user", "admin", "moderator"],
      default: "user",
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true, // Tự động thêm createdAt và updatedAt
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Middleware - Hash password trước khi lưu
userSchema.pre("save", async function (next) {
  // Chỉ hash password khi nó được thay đổi
  if (!this.isModified("password")) return next();

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Middleware - Tạo stream key khi user trở thành streamer
userSchema.pre("save", function (next) {
  if (this.isStreamer && !this.streamKey) {
    this.streamKey = crypto.randomBytes(20).toString("hex");
  }
  next();
});

// Middleware - Cập nhật lastSeen khi user đăng nhập
userSchema.pre("save", function (next) {
  this.lastSeen = Date.now();
  next();
});

// ===== PHƯƠNG THỨC CRUD CƠ BẢN =====

// CREATE - Tạo user mới
userSchema.statics.createUser = async function (userData) {
  try {
    const newUser = new this(userData);

    // Thêm dòng này để kiểm tra validation trước khi lưu
    const validationError = newUser.validateSync();
    if (validationError) {
      console.error("Validation error:", validationError);
      throw validationError;
    }

    return await newUser.save();
  } catch (error) {
    // Xử lý lỗi chi tiết hơn
    console.error("Error details:", error);

    if (error.name === "ValidationError") {
      // Lỗi validation
      const validationErrors = {};
      for (const field in error.errors) {
        validationErrors[field] = error.errors[field].message;
      }
      throw new Error(`Lỗi validation: ${JSON.stringify(validationErrors)}`);
    } else if (error.code === 11000) {
      // Lỗi duplicate key (unique constraint)
      const field = Object.keys(error.keyPattern)[0];
      throw new Error(`${field} đã tồn tại trong hệ thống`);
    } else {
      // Lỗi khác
      throw new Error(`Lỗi khi tạo user: ${error.message}`);
    }
  }
};

// READ - Lấy tất cả users
userSchema.statics.getAllUsers = async function (
  filter = {},
  limit = 100,
  skip = 0,
  sort = { createdAt: -1 }
) {
  try {
    return await this.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select("-password");
  } catch (error) {
    throw new Error(`Lỗi khi lấy danh sách users: ${error.message}`);
  }
};

// READ - Lấy user theo ID
userSchema.statics.getUserById = async function (userId) {
  try {
    const user = await this.findById(userId).select("-password");
    if (!user) {
      throw new Error("User không tồn tại");
    }
    return user;
  } catch (error) {
    throw new Error(`Lỗi khi tìm user: ${error.message}`);
  }
};

// READ - Lấy user theo username hoặc email
userSchema.statics.getUserByCredentials = async function (login) {
  try {
    const user = await this.findOne({
      $or: [{ email: login }, { username: login }],
    }).select("-password");

    if (!user) {
      throw new Error("User không tồn tại");
    }

    return user;
  } catch (error) {
    throw new Error(`Lỗi khi tìm user: ${error.message}`);
  }
};

// UPDATE - Cập nhật user
userSchema.statics.updateUser = async function (userId, updateData) {
  try {
    const updatedUser = await this.findByIdAndUpdate(userId, updateData, {
      new: true, // Trả về document đã được cập nhật
      runValidators: true, // Chạy validation khi cập nhật
    }).select("-password");

    if (!updatedUser) {
      throw new Error("User không tồn tại");
    }

    return updatedUser;
  } catch (error) {
    throw new Error(`Lỗi khi cập nhật user: ${error.message}`);
  }
};

// DELETE - Xóa user
userSchema.statics.deleteUser = async function (userId) {
  try {
    const deletedUser = await this.findByIdAndDelete(userId);

    if (!deletedUser) {
      throw new Error("User không tồn tại");
    }

    return deletedUser;
  } catch (error) {
    throw new Error(`Lỗi khi xóa user: ${error.message}`);
  }
};

// DELETE - Xóa mềm (soft delete) user
userSchema.statics.softDeleteUser = async function (userId) {
  try {
    const updatedUser = await this.findByIdAndUpdate(
      userId,
      { isActive: false },
      { new: true }
    ).select("-password");

    if (!updatedUser) {
      throw new Error("User không tồn tại");
    }

    return updatedUser;
  } catch (error) {
    throw new Error(`Lỗi khi xóa mềm user: ${error.message}`);
  }
};

// Method - So sánh password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model("User", userSchema);

module.exports = User;
