const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const notificationSchema = new Schema(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sender: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    type: {
      type: String,
      enum: [
        "stream_started",
        "new_follower",
        "subscription",
        "donation",
        "mention",
        "system",
        "other",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    read: {
      type: Boolean,
      default: false,
      index: true,
    },
    relatedResource: {
      resourceType: {
        type: String,
        enum: [
          "stream",
          "channel",
          "user",
          "chat",
          "donation",
          "subscription",
          "system",
          "other",
        ],
      },
      resourceId: {
        type: Schema.Types.ObjectId,
      },
    },
    metadata: {
      type: Map,
      of: Schema.Types.Mixed,
      default: {},
    },
    expiresAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Tạo index cho việc tìm kiếm thông báo chưa đọc
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

// Tạo index cho việc tìm kiếm thông báo theo loại
notificationSchema.index({ recipient: 1, type: 1, createdAt: -1 });

/**
 * Tạo thông báo mới
 * @param {Object} notificationData - Dữ liệu thông báo
 * @returns {Promise<Object>} - Thông báo đã tạo
 */
notificationSchema.statics.createNotification = async function (
  notificationData
) {
  try {
    const notification = new this(notificationData);
    await notification.save();
    return notification;
  } catch (error) {
    throw new Error(`Không thể tạo thông báo: ${error.message}`);
  }
};

/**
 * Lấy tất cả thông báo của một người dùng
 * @param {ObjectId} userId - ID của người dùng
 * @param {Object} options - Tùy chọn phân trang và lọc
 * @returns {Promise<Array>} - Danh sách thông báo
 */
notificationSchema.statics.getNotificationsForUser = async function (
  userId,
  options = {}
) {
  const {
    limit = 20,
    skip = 0,
    sort = { createdAt: -1 },
    unreadOnly = false,
    type = null,
  } = options;

  const query = { recipient: userId };

  if (unreadOnly) {
    query.read = false;
  }

  if (type) {
    query.type = type;
  }

  try {
    const notifications = await this.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("sender", "username displayName avatar")
      .exec();

    const total = await this.countDocuments(query);
    const unreadCount = await this.countDocuments({
      recipient: userId,
      read: false,
    });

    return {
      notifications,
      pagination: {
        total,
        unreadCount,
        limit,
        skip,
      },
    };
  } catch (error) {
    throw new Error(`Không thể lấy thông báo: ${error.message}`);
  }
};

/**
 * Đánh dấu thông báo đã đọc
 * @param {ObjectId} notificationId - ID của thông báo
 * @returns {Promise<Object>} - Thông báo đã cập nhật
 */
notificationSchema.statics.markAsRead = async function (notificationId) {
  try {
    const notification = await this.findByIdAndUpdate(
      notificationId,
      { read: true },
      { new: true }
    );

    if (!notification) {
      throw new Error("Không tìm thấy thông báo");
    }

    return notification;
  } catch (error) {
    throw new Error(`Không thể đánh dấu thông báo đã đọc: ${error.message}`);
  }
};

/**
 * Đánh dấu tất cả thông báo của người dùng đã đọc
 * @param {ObjectId} userId - ID của người dùng
 * @returns {Promise<Object>} - Kết quả cập nhật
 */
notificationSchema.statics.markAllAsRead = async function (userId) {
  try {
    const result = await this.updateMany(
      { recipient: userId, read: false },
      { read: true }
    );

    return {
      success: true,
      modifiedCount: result.nModified || result.modifiedCount,
    };
  } catch (error) {
    throw new Error(
      `Không thể đánh dấu tất cả thông báo đã đọc: ${error.message}`
    );
  }
};

/**
 * Xóa thông báo
 * @param {ObjectId} notificationId - ID của thông báo
 * @param {ObjectId} userId - ID của người dùng (để đảm bảo quyền xóa)
 * @returns {Promise<Boolean>} - Kết quả xóa
 */
notificationSchema.statics.deleteNotification = async function (
  notificationId,
  userId
) {
  try {
    const notification = await this.findOneAndDelete({
      _id: notificationId,
      recipient: userId,
    });

    if (!notification) {
      throw new Error("Không tìm thấy thông báo hoặc không có quyền xóa");
    }

    return true;
  } catch (error) {
    throw new Error(`Không thể xóa thông báo: ${error.message}`);
  }
};

/**
 * Xóa tất cả thông báo của người dùng
 * @param {ObjectId} userId - ID của người dùng
 * @param {Object} filters - Bộ lọc bổ sung (ví dụ: theo loại)
 * @returns {Promise<Object>} - Kết quả xóa
 */
notificationSchema.statics.deleteAllNotifications = async function (
  userId,
  filters = {}
) {
  try {
    const query = { recipient: userId, ...filters };
    const result = await this.deleteMany(query);

    return {
      success: true,
      deletedCount: result.deletedCount,
    };
  } catch (error) {
    throw new Error(`Không thể xóa tất cả thông báo: ${error.message}`);
  }
};

/**
 * Tạo thông báo hàng loạt cho nhiều người dùng
 * @param {Array<ObjectId>} recipientIds - Danh sách ID người dùng nhận thông báo
 * @param {Object} notificationData - Dữ liệu thông báo (không bao gồm recipient)
 * @returns {Promise<Object>} - Kết quả tạo thông báo
 */
notificationSchema.statics.createBulkNotifications = async function (
  recipientIds,
  notificationData
) {
  try {
    const notifications = recipientIds.map((recipientId) => ({
      ...notificationData,
      recipient: recipientId,
    }));

    const result = await this.insertMany(notifications);

    return {
      success: true,
      count: result.length,
      notifications: result,
    };
  } catch (error) {
    throw new Error(`Không thể tạo thông báo hàng loạt: ${error.message}`);
  }
};

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
