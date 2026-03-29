const mongoose = require("mongoose");

const channelSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Chủ kênh là bắt buộc"],
    },
    name: {
      type: String,
      required: [true, "Tên kênh là bắt buộc"],
      trim: true,
      maxlength: [50, "Tên kênh không được vượt quá 50 ký tự"],
    },
    description: {
      type: String,
      maxlength: [1000, "Mô tả kênh không được vượt quá 1000 ký tự"],
      default: "",
    },
    banner: {
      type: String,
      default: "default-banner.png",
    },
    category: {
      type: String,
      enum: ["gaming", "irl", "music", "creative", "esports", "other"],
      default: "other",
    },
  tags: [
      {
        type: String,
        trim: true,
        maxlength: [20, "Tag không được vượt quá 20 ký tự"],
      },
  ],
  liveArmedUntil: {
    type: Date,
    default: null,
  },
    followers: {
      type: Number,
      default: 0,
    },
    totalViews: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    customURL: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      lowercase: true,
      match: [
        /^[a-z0-9_-]+$/,
        "Custom URL chỉ được chứa chữ cái thường, số, dấu gạch dưới và dấu gạch ngang",
      ],
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual để lấy thông tin stream hiện tại - tạm thời comment lại
/* 
channelSchema.virtual("currentStream", {
  ref: "Stream",
  localField: "_id",
  foreignField: "channel",
  justOne: true,
  options: { sort: { createdAt: -1 }, limit: 1 },
});
*/

// ===== CRUD OPERATIONS =====

// CREATE - Tạo kênh mới
channelSchema.statics.createChannel = async function (channelData) {
  try {
    // Kiểm tra xem người dùng đã có kênh chưa
    const existingChannel = await this.findOne({ owner: channelData.owner });
    if (existingChannel) {
      throw new Error("Người dùng này đã có kênh");
    }

    // Tạo kênh mới
    const channel = new this(channelData);

    // Validate trước khi lưu
    const validationError = channel.validateSync();
    if (validationError) {
      throw validationError;
    }

    // Lưu kênh vào database
    await channel.save();
    return channel;
  } catch (error) {
    // Xử lý lỗi duplicate key (unique constraint)
    if (error.code === 11000) {
      throw new Error("Custom URL đã được sử dụng. Vui lòng chọn URL khác.");
    }
    throw error;
  }
};

// READ - Lấy tất cả kênh với phân trang và lọc
channelSchema.statics.getAllChannels = async function (
  filters = {},
  page = 1,
  limit = 10,
  sort = { createdAt: -1 }
) {
  try {
    const skip = (page - 1) * limit;

    // Xây dựng query dựa trên filters
    const query = {};

    if (filters.category) query.category = filters.category;
    if (filters.isActive !== undefined) query.isActive = filters.isActive;
    if (filters.isVerified !== undefined) query.isVerified = filters.isVerified;
    if (filters.search) {
      query.$or = [
        { name: { $regex: filters.search, $options: "i" } },
        { description: { $regex: filters.search, $options: "i" } },
        { customURL: { $regex: filters.search, $options: "i" } },
      ];
    }

    // Thực hiện query với populate owner
    const channels = await this.find(query)
      .populate("owner", "username displayName avatar isVerified")
      .sort(sort)
      .skip(skip)
      .limit(limit);

    // Đếm tổng số kênh thỏa mãn điều kiện
    const total = await this.countDocuments(query);

    return {
      channels,
      pagination: {
        total,
        page,
        limit,
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    throw error;
  }
};

// READ - Lấy kênh theo ID
channelSchema.statics.getChannelById = async function (channelId) {
  try {
    const channel = await this.findById(channelId)
      .populate("owner", "username displayName avatar isVerified");
      // Tạm thời bỏ populate currentStream
      // .populate("currentStream");

    if (!channel) {
      throw new Error("Không tìm thấy kênh");
    }

    return channel;
  } catch (error) {
    throw error;
  }
};

// READ - Lấy kênh theo custom URL
channelSchema.statics.findByCustomURL = function (customURL) {
  return this.findOne({ customURL: customURL.toLowerCase() })
    .populate("owner", "username displayName avatar isVerified");
    // Tạm thời bỏ populate currentStream
    // .populate("currentStream");
};

// READ - Lấy kênh theo ID chủ sở hữu
channelSchema.statics.findByOwner = function (ownerId) {
  return this.findOne({ owner: ownerId });
  // Tạm thời bỏ populate currentStream
  // .populate("currentStream");
};

// UPDATE - Cập nhật kênh
channelSchema.statics.updateChannel = async function (
  channelId,
  updateData,
  ownerId
) {
  try {
    // Tìm kênh cần cập nhật
    const channel = await this.findById(channelId);

    if (!channel) {
      throw new Error("Không tìm thấy kênh");
    }

    // Kiểm tra quyền sở hữu (nếu không phải admin)
    if (ownerId && channel.owner.toString() !== ownerId.toString()) {
      throw new Error("Bạn không có quyền cập nhật kênh này");
    }

    // Loại bỏ các trường không được phép cập nhật
    const safeUpdateData = { ...updateData };
    delete safeUpdateData.owner; // Không cho phép thay đổi chủ sở hữu
    delete safeUpdateData.followers; // Không cho phép thay đổi trực tiếp số người theo dõi
    delete safeUpdateData.totalViews; // Không cho phép thay đổi trực tiếp số lượt xem

    // Cập nhật kênh
    const updatedChannel = await this.findByIdAndUpdate(
      channelId,
      { $set: safeUpdateData },
      { new: true, runValidators: true }
    ).populate("owner", "username displayName avatar isVerified");

    return updatedChannel;
  } catch (error) {
    // Xử lý lỗi duplicate key (unique constraint)
    if (error.code === 11000) {
      throw new Error("Custom URL đã được sử dụng. Vui lòng chọn URL khác.");
    }
    throw error;
  }
};

// DELETE - Xóa kênh
channelSchema.statics.deleteChannel = async function (channelId, ownerId) {
  try {
    // Tìm kênh cần xóa
    const channel = await this.findById(channelId);

    if (!channel) {
      throw new Error("Không tìm thấy kênh");
    }

    // Kiểm tra quyền sở hữu (nếu không phải admin)
    if (ownerId && channel.owner.toString() !== ownerId.toString()) {
      throw new Error("Bạn không có quyền xóa kênh này");
    }

    // Xóa kênh
    await this.findByIdAndDelete(channelId);

    // Có thể thêm logic để xóa các streams liên quan, follows, v.v.

    return { message: "Xóa kênh thành công" };
  } catch (error) {
    throw error;
  }
};

// Phương thức tĩnh để tăng số lượng người theo dõi
channelSchema.statics.increaseFollowers = async function (channelId) {
  return this.findByIdAndUpdate(
    channelId,
    { $inc: { followers: 1 } },
    { new: true }
  );
};

// Phương thức tĩnh để giảm số lượng người theo dõi
channelSchema.statics.decreaseFollowers = async function (channelId) {
  return this.findByIdAndUpdate(
    channelId,
    { $inc: { followers: -1 } },
    { new: true }
  );
};

// Phương thức tĩnh để tăng tổng số lượt xem
channelSchema.statics.increaseViews = async function (channelId) {
  return this.findByIdAndUpdate(
    channelId,
    { $inc: { totalViews: 1 } },
    { new: true }
  );
};

const Channel = mongoose.model("Channel", channelSchema);

module.exports = Channel;
