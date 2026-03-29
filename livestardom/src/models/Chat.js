const mongoose = require("mongoose");

const chatSchema = new mongoose.Schema(
  {
    stream: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      required: [true, "Stream là bắt buộc"],
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User là bắt buộc"],
    },
    message: {
      type: String,
      required: [true, "Nội dung tin nhắn là bắt buộc"],
      trim: true,
      maxlength: [500, "Tin nhắn không được vượt quá 500 ký tự"],
    },
    type: {
      type: String,
      enum: ["text", "emote", "subscription", "donation", "system"],
      default: "text",
    },
    metadata: {
      // Dữ liệu bổ sung cho các loại tin nhắn đặc biệt
      // Ví dụ: thông tin về donation, subscription, emote, v.v.
      amount: Number, // Số tiền donation
      months: Number, // Số tháng subscription
      tier: String, // Cấp độ subscription
      emoteId: String, // ID của emote
      color: String, // Màu của tin nhắn
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    isHighlighted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Index để tối ưu truy vấn
chatSchema.index({ stream: 1, createdAt: -1 });
chatSchema.index({ user: 1, stream: 1 });

// ===== CRUD OPERATIONS =====

// CREATE - Tạo tin nhắn mới
chatSchema.statics.createMessage = async function (messageData) {
  try {
    // Kiểm tra xem stream có tồn tại và đang live không
    const Stream = mongoose.model("Stream");
    const stream = await Stream.findById(messageData.stream);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    if (!stream.isLive) {
      throw new Error("Stream đã kết thúc, không thể gửi tin nhắn");
    }

    // Kiểm tra xem user có tồn tại không
    const User = mongoose.model("User");
    const user = await User.findById(messageData.user);
    if (!user) {
      throw new Error("User không tồn tại");
    }

    // Tạo tin nhắn mới
    const message = new this(messageData);

    // Validate trước khi lưu
    const validationError = message.validateSync();
    if (validationError) {
      throw validationError;
    }

    // Lưu tin nhắn
    await message.save();

    return message;
  } catch (error) {
    throw error;
  }
};

// READ - Lấy tin nhắn của một stream
chatSchema.statics.getMessagesByStream = async function (
  streamId,
  options = {}
) {
  try {
    const { limit = 50, page = 1, sort = "-createdAt" } = options;
    const skip = (page - 1) * limit;

    // Xây dựng query
    const query = { stream: streamId, isDeleted: false };

    // Thực hiện query
    const messages = await this.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("user", "username displayName avatar");

    // Đếm tổng số tin nhắn
    const total = await this.countDocuments(query);

    return {
      messages,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    throw error;
  }
};

// READ - Lấy tin nhắn của một user trong một stream
chatSchema.statics.getMessagesByUser = async function (
  streamId,
  userId,
  options = {}
) {
  try {
    const { limit = 20, page = 1, sort = "-createdAt" } = options;
    const skip = (page - 1) * limit;

    // Xây dựng query
    const query = { stream: streamId, user: userId, isDeleted: false };

    // Thực hiện query
    const messages = await this.find(query).sort(sort).skip(skip).limit(limit);

    // Đếm tổng số tin nhắn
    const total = await this.countDocuments(query);

    return {
      messages,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit),
      },
    };
  } catch (error) {
    throw error;
  }
};

// UPDATE - Xóa tin nhắn (soft delete)
chatSchema.statics.deleteMessage = async function (messageId, deletedBy) {
  try {
    const message = await this.findById(messageId);
    if (!message) {
      throw new Error("Tin nhắn không tồn tại");
    }

    // Kiểm tra quyền xóa (chỉ user gửi tin nhắn, moderator hoặc admin mới được xóa)
    const User = mongoose.model("User");
    const user = await User.findById(deletedBy);
    if (!user) {
      throw new Error("User không tồn tại");
    }

    // Kiểm tra xem user có quyền xóa không
    const isAuthor = message.user.toString() === deletedBy.toString();
    const isModerator = user.role === "moderator" || user.role === "admin";

    if (!isAuthor && !isModerator) {
      throw new Error("Bạn không có quyền xóa tin nhắn này");
    }

    // Soft delete tin nhắn
    message.isDeleted = true;
    message.deletedBy = deletedBy;
    await message.save();

    return { message: "Tin nhắn đã được xóa thành công" };
  } catch (error) {
    throw error;
  }
};

// UPDATE - Highlight tin nhắn
chatSchema.statics.highlightMessage = async function (messageId, userId) {
  try {
    const message = await this.findById(messageId);
    if (!message) {
      throw new Error("Tin nhắn không tồn tại");
    }

    // Kiểm tra quyền highlight (chỉ streamer, moderator hoặc admin mới được highlight)
    const User = mongoose.model("User");
    const user = await User.findById(userId);
    if (!user) {
      throw new Error("User không tồn tại");
    }

    // Lấy thông tin stream
    const Stream = mongoose.model("Stream");
    const stream = await Stream.findById(message.stream);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    // Kiểm tra xem user có quyền highlight không
    const isStreamer = stream.streamer.toString() === userId.toString();
    const isModerator = user.role === "moderator" || user.role === "admin";

    if (!isStreamer && !isModerator) {
      throw new Error("Bạn không có quyền highlight tin nhắn này");
    }

    // Toggle trạng thái highlight
    message.isHighlighted = !message.isHighlighted;
    await message.save();

    return message;
  } catch (error) {
    throw error;
  }
};

// DELETE - Xóa tất cả tin nhắn của một user trong một stream
chatSchema.statics.deleteAllMessagesByUser = async function (
  streamId,
  userId,
  deletedBy
) {
  try {
    // Kiểm tra quyền xóa (chỉ streamer, moderator hoặc admin mới được xóa tất cả)
    const User = mongoose.model("User");
    const user = await User.findById(deletedBy);
    if (!user) {
      throw new Error("User không tồn tại");
    }

    // Lấy thông tin stream
    const Stream = mongoose.model("Stream");
    const stream = await Stream.findById(streamId);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    // Kiểm tra xem user có quyền xóa không
    const isStreamer = stream.streamer.toString() === deletedBy.toString();
    const isModerator = user.role === "moderator" || user.role === "admin";

    if (!isStreamer && !isModerator) {
      throw new Error("Bạn không có quyền xóa tin nhắn");
    }

    // Soft delete tất cả tin nhắn của user trong stream
    const result = await this.updateMany(
      { stream: streamId, user: userId, isDeleted: false },
      { isDeleted: true, deletedBy: deletedBy }
    );

    return { message: `Đã xóa ${result.modifiedCount} tin nhắn` };
  } catch (error) {
    throw error;
  }
};

const Chat = mongoose.model("Chat", chatSchema);

module.exports = Chat;
