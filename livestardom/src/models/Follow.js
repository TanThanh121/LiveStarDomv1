const mongoose = require("mongoose");

const followSchema = new mongoose.Schema(
  {
    follower: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "ID người theo dõi là bắt buộc"],
    },
    following: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Channel",
      required: [true, "ID kênh được theo dõi là bắt buộc"],
    },
    notifications: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Đảm bảo mỗi người dùng chỉ có thể theo dõi một kênh một lần
followSchema.index({ follower: 1, following: 1 }, { unique: true });

// ===== CRUD OPERATIONS =====

// CREATE - Tạo follow mới (người dùng theo dõi người dùng khác)
followSchema.statics.createFollow = async function (followData) {
  try {
    // Kiểm tra xem đã tồn tại follow này chưa
    const existingFollow = await this.findOne({
      follower: followData.follower,
      following: followData.following,
    });

    // Nếu đã tồn tại và đang active, báo lỗi
    if (existingFollow && existingFollow.isActive) {
      throw new Error("Người dùng đã theo dõi kênh này");
    }

    // Nếu đã tồn tại nhưng không active (đã unfollow trước đó), kích hoạt lại
    if (existingFollow && !existingFollow.isActive) {
      existingFollow.isActive = true;
      existingFollow.notifications = followData.notifications || true;
      await existingFollow.save();

      // Cập nhật số lượng người theo dõi cho kênh
      await mongoose.model("Channel").increaseFollowers(followData.following);

      // Cập nhật số lượng đang theo dõi cho người dùng
      await mongoose
        .model("User")
        .findByIdAndUpdate(followData.follower, { $inc: { following: 1 } });

      return existingFollow;
    }

    // Tạo follow mới
    const follow = new this(followData);
    await follow.save();

    // Cập nhật số lượng người theo dõi cho kênh
    await mongoose.model("Channel").increaseFollowers(followData.following);

    // Cập nhật số lượng đang theo dõi cho người dùng
    await mongoose
      .model("User")
      .findByIdAndUpdate(followData.follower, { $inc: { following: 1 } });

    return follow;
  } catch (error) {
    // Xử lý lỗi duplicate key (unique constraint)
    if (error.code === 11000) {
      throw new Error("Người dùng đã theo dõi kênh này");
    }
    throw error;
  }
};

// READ - Lấy tất cả kênh mà người dùng đang theo dõi
followSchema.statics.getFollowingByUser = async function (
  userId,
  page = 1,
  limit = 10
) {
  try {
    const skip = (page - 1) * limit;

    const follows = await this.find({ follower: userId, isActive: true })
      .populate(
        "following",
        "name customURL banner category followers totalViews"
      )
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await this.countDocuments({
      follower: userId,
      isActive: true,
    });

    return {
      follows,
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

// READ - Lấy tất cả người dùng đang theo dõi một kênh
followSchema.statics.getFollowersByChannel = async function (
  channelId,
  page = 1,
  limit = 10
) {
  try {
    const skip = (page - 1) * limit;

    const follows = await this.find({ following: channelId, isActive: true })
      .populate("follower", "username displayName avatar isVerified")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await this.countDocuments({
      following: channelId,
      isActive: true,
    });

    return {
      follows,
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

// READ - Kiểm tra xem người dùng có đang theo dõi kênh không
followSchema.statics.checkFollowing = async function (userId, channelId) {
  try {
    const follow = await this.findOne({
      follower: userId,
      following: channelId,
      isActive: true,
    });

    return !!follow; // Trả về true nếu tồn tại, false nếu không
  } catch (error) {
    throw error;
  }
};

// UPDATE - Cập nhật thông báo
followSchema.statics.updateNotifications = async function (
  userId,
  channelId,
  notifications
) {
  try {
    const follow = await this.findOne({
      follower: userId,
      following: channelId,
      isActive: true,
    });

    if (!follow) {
      throw new Error("Không tìm thấy follow hoặc đã bị hủy");
    }

    follow.notifications = notifications;
    await follow.save();

    return follow;
  } catch (error) {
    throw error;
  }
};

// DELETE - Hủy theo dõi (soft delete)
followSchema.statics.unfollow = async function (userId, channelId) {
  try {
    const follow = await this.findOne({
      follower: userId,
      following: channelId,
      isActive: true,
    });

    if (!follow) {
      throw new Error("Người dùng không theo dõi kênh này");
    }

    follow.isActive = false;
    await follow.save();

    // Giảm số lượng người theo dõi cho kênh
    await mongoose.model("Channel").decreaseFollowers(channelId);

    // Giảm số lượng đang theo dõi cho người dùng
    await mongoose
      .model("User")
      .findByIdAndUpdate(userId, { $inc: { following: -1 } });

    return { message: "Đã hủy theo dõi kênh thành công" };
  } catch (error) {
    throw error;
  }
};

const Follow = mongoose.model("Follow", followSchema);

module.exports = Follow;
