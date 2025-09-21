const mongoose = require("mongoose");

const scheduleSchema = new mongoose.Schema(
  {
    channel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Channel",
      required: [true, "Channel là bắt buộc"],
    },
    streamer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Streamer là bắt buộc"],
    },
    title: {
      type: String,
      required: [true, "Tiêu đề lịch stream là bắt buộc"],
      trim: true,
      maxlength: [100, "Tiêu đề lịch stream không được vượt quá 100 ký tự"],
    },
    description: {
      type: String,
      maxlength: [1000, "Mô tả lịch stream không được vượt quá 1000 ký tự"],
      default: "",
    },
    scheduledStartTime: {
      type: Date,
      required: [true, "Thời gian bắt đầu là bắt buộc"],
    },
    estimatedDuration: {
      type: Number, // Thời lượng dự kiến tính bằng phút
      default: 60,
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
    thumbnail: {
      type: String,
      default: "default-schedule-thumbnail.png",
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringPattern: {
      // Mẫu lặp lại (chỉ áp dụng nếu isRecurring = true)
      frequency: {
        type: String,
        enum: ["daily", "weekly", "monthly"],
        default: "weekly",
      },
      daysOfWeek: [
        {
          type: Number, // 0: Chủ nhật, 1: Thứ 2, ..., 6: Thứ 7
          min: 0,
          max: 6,
        },
      ],
      monthlyDay: {
        type: Number, // Ngày trong tháng (1-31)
        min: 1,
        max: 31,
      },
      endDate: {
        type: Date, // Ngày kết thúc lặp lại (null = không có ngày kết thúc)
        default: null,
      },
    },
    status: {
      type: String,
      enum: ["scheduled", "live", "completed", "cancelled"],
      default: "scheduled",
    },
    actualStream: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Stream",
      default: null,
    },
    notificationSent: {
      type: Boolean,
      default: false,
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index để tối ưu truy vấn
scheduleSchema.index({ channel: 1, scheduledStartTime: 1 });
scheduleSchema.index({ streamer: 1, scheduledStartTime: 1 });
scheduleSchema.index({ scheduledStartTime: 1, status: 1 });

// ===== CRUD OPERATIONS =====

// CREATE - Tạo lịch stream mới
scheduleSchema.statics.createSchedule = async function (scheduleData) {
  try {
    // Kiểm tra xem channel có tồn tại không
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(scheduleData.channel);
    if (!channel) {
      throw new Error("Channel không tồn tại");
    }

    // Kiểm tra xem streamer có tồn tại không
    const User = mongoose.model("User");
    const streamer = await User.findById(scheduleData.streamer);
    if (!streamer) {
      throw new Error("Streamer không tồn tại");
    }

    // Kiểm tra xem streamer có phải là chủ sở hữu của channel không
    if (channel.owner.toString() !== streamer._id.toString()) {
      throw new Error("Streamer không phải là chủ sở hữu của channel này");
    }

    // Kiểm tra thời gian bắt đầu phải trong tương lai
    const now = new Date();
    if (new Date(scheduleData.scheduledStartTime) < now) {
      throw new Error("Thời gian bắt đầu phải trong tương lai");
    }

    // Tạo lịch stream mới
    const schedule = new this(scheduleData);

    // Validate trước khi lưu
    const validationError = schedule.validateSync();
    if (validationError) {
      throw validationError;
    }

    // Lưu lịch stream
    await schedule.save();

    return schedule;
  } catch (error) {
    throw error;
  }
};

// READ - Lấy tất cả lịch stream sắp tới
scheduleSchema.statics.getUpcomingSchedules = async function (options = {}) {
  try {
    const { limit = 20, page = 1, sort = "scheduledStartTime" } = options;
    const skip = (page - 1) * limit;

    // Xây dựng query
    const now = new Date();
    const query = {
      scheduledStartTime: { $gt: now },
      status: "scheduled",
      isPublic: true,
    };

    // Thêm filter theo category nếu có
    if (options.category) {
      query.category = options.category;
    }

    // Thêm filter theo tag nếu có
    if (options.tag) {
      query.tags = options.tag;
    }

    // Thực hiện query
    const schedules = await this.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("channel", "name banner")
      .populate("streamer", "username displayName avatar");

    // Đếm tổng số lịch stream
    const total = await this.countDocuments(query);

    return {
      schedules,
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

// READ - Lấy lịch stream của một channel
scheduleSchema.statics.getSchedulesByChannel = async function (
  channelId,
  options = {}
) {
  try {
    const {
      limit = 20,
      page = 1,
      sort = "scheduledStartTime",
      includeCompleted = false,
    } = options;
    const skip = (page - 1) * limit;

    // Xây dựng query
    const query = { channel: channelId };

    // Nếu không bao gồm các lịch đã hoàn thành, chỉ lấy các lịch đang scheduled hoặc live
    if (!includeCompleted) {
      query.status = { $in: ["scheduled", "live"] };
    }

    // Thực hiện query
    const schedules = await this.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("streamer", "username displayName avatar");

    // Đếm tổng số lịch stream
    const total = await this.countDocuments(query);

    return {
      schedules,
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

// READ - Lấy lịch stream của một streamer
scheduleSchema.statics.getSchedulesByStreamer = async function (
  streamerId,
  options = {}
) {
  try {
    const {
      limit = 20,
      page = 1,
      sort = "scheduledStartTime",
      includeCompleted = false,
    } = options;
    const skip = (page - 1) * limit;

    // Xây dựng query
    const query = { streamer: streamerId };

    // Nếu không bao gồm các lịch đã hoàn thành, chỉ lấy các lịch đang scheduled hoặc live
    if (!includeCompleted) {
      query.status = { $in: ["scheduled", "live"] };
    }

    // Thực hiện query
    const schedules = await this.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("channel", "name banner");

    // Đếm tổng số lịch stream
    const total = await this.countDocuments(query);

    return {
      schedules,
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

// READ - Lấy chi tiết một lịch stream
scheduleSchema.statics.getScheduleById = async function (scheduleId) {
  try {
    const schedule = await this.findById(scheduleId)
      .populate("channel", "name description banner category tags")
      .populate("streamer", "username displayName avatar")
      .populate("actualStream", "title startedAt endedAt isLive viewers");

    if (!schedule) {
      throw new Error("Lịch stream không tồn tại");
    }

    return schedule;
  } catch (error) {
    throw error;
  }
};

// UPDATE - Cập nhật thông tin lịch stream
scheduleSchema.statics.updateSchedule = async function (
  scheduleId,
  updateData,
  streamerId
) {
  try {
    // Tìm lịch stream cần cập nhật
    const schedule = await this.findById(scheduleId);
    if (!schedule) {
      throw new Error("Lịch stream không tồn tại");
    }

    // Kiểm tra quyền cập nhật (chỉ streamer tạo lịch mới được cập nhật)
    if (schedule.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền cập nhật lịch stream này");
    }

    // Không cho phép cập nhật lịch stream đã kết thúc hoặc đã hủy
    if (schedule.status === "completed" || schedule.status === "cancelled") {
      throw new Error("Không thể cập nhật lịch stream đã kết thúc hoặc đã hủy");
    }

    // Kiểm tra thời gian bắt đầu mới phải trong tương lai
    if (updateData.scheduledStartTime) {
      const now = new Date();
      if (new Date(updateData.scheduledStartTime) < now) {
        throw new Error("Thời gian bắt đầu phải trong tương lai");
      }
    }

    // Cập nhật thông tin lịch stream
    Object.keys(updateData).forEach((key) => {
      // Không cho phép cập nhật channel và streamer
      if (
        key !== "channel" &&
        key !== "streamer" &&
        key !== "status" &&
        key !== "actualStream"
      ) {
        schedule[key] = updateData[key];
      }
    });

    // Validate trước khi lưu
    const validationError = schedule.validateSync();
    if (validationError) {
      throw validationError;
    }

    // Lưu lịch stream
    await schedule.save();

    return schedule;
  } catch (error) {
    throw error;
  }
};

// UPDATE - Bắt đầu stream theo lịch
scheduleSchema.statics.startScheduledStream = async function (
  scheduleId,
  streamData,
  streamerId
) {
  try {
    // Tìm lịch stream cần bắt đầu
    const schedule = await this.findById(scheduleId);
    if (!schedule) {
      throw new Error("Lịch stream không tồn tại");
    }

    // Kiểm tra quyền bắt đầu stream (chỉ streamer tạo lịch mới được bắt đầu)
    if (schedule.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền bắt đầu stream này");
    }

    // Không cho phép bắt đầu lịch stream đã kết thúc hoặc đã hủy
    if (schedule.status === "completed" || schedule.status === "cancelled") {
      throw new Error("Không thể bắt đầu lịch stream đã kết thúc hoặc đã hủy");
    }

    // Tạo stream mới
    const Stream = mongoose.model("Stream");
    const newStreamData = {
      title: streamData.title || schedule.title,
      description: streamData.description || schedule.description,
      channel: schedule.channel,
      streamer: schedule.streamer,
      category: streamData.category || schedule.category,
      tags: streamData.tags || schedule.tags,
      thumbnail: streamData.thumbnail || schedule.thumbnail,
      streamPath: streamData.streamPath,
      streamKey: streamData.streamKey,
    };

    const newStream = await Stream.createStream(newStreamData);

    // Cập nhật lịch stream
    schedule.status = "live";
    schedule.actualStream = newStream._id;
    await schedule.save();

    return {
      schedule,
      stream: newStream,
    };
  } catch (error) {
    throw error;
  }
};

// UPDATE - Hủy lịch stream
scheduleSchema.statics.cancelSchedule = async function (
  scheduleId,
  streamerId
) {
  try {
    // Tìm lịch stream cần hủy
    const schedule = await this.findById(scheduleId);
    if (!schedule) {
      throw new Error("Lịch stream không tồn tại");
    }

    // Kiểm tra quyền hủy lịch (chỉ streamer tạo lịch mới được hủy)
    if (schedule.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền hủy lịch stream này");
    }

    // Không cho phép hủy lịch stream đã kết thúc hoặc đã hủy
    if (schedule.status === "completed" || schedule.status === "cancelled") {
      throw new Error("Không thể hủy lịch stream đã kết thúc hoặc đã hủy");
    }

    // Không cho phép hủy lịch stream đang live
    if (schedule.status === "live") {
      throw new Error(
        "Không thể hủy lịch stream đang live, hãy kết thúc stream trước"
      );
    }

    // Cập nhật trạng thái lịch stream
    schedule.status = "cancelled";
    await schedule.save();

    return schedule;
  } catch (error) {
    throw error;
  }
};

// UPDATE - Đánh dấu lịch stream đã hoàn thành (khi stream kết thúc)
scheduleSchema.statics.completeSchedule = async function (streamId) {
  try {
    // Tìm lịch stream có actualStream là streamId
    const schedule = await this.findOne({
      actualStream: streamId,
      status: "live",
    });
    if (!schedule) {
      return null; // Không tìm thấy lịch stream tương ứng
    }

    // Cập nhật trạng thái lịch stream
    schedule.status = "completed";
    await schedule.save();

    return schedule;
  } catch (error) {
    throw error;
  }
};

// DELETE - Xóa lịch stream
scheduleSchema.statics.deleteSchedule = async function (
  scheduleId,
  streamerId
) {
  try {
    // Tìm lịch stream cần xóa
    const schedule = await this.findById(scheduleId);
    if (!schedule) {
      throw new Error("Lịch stream không tồn tại");
    }

    // Kiểm tra quyền xóa lịch (chỉ streamer tạo lịch mới được xóa)
    if (schedule.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền xóa lịch stream này");
    }

    // Không cho phép xóa lịch stream đang live
    if (schedule.status === "live") {
      throw new Error(
        "Không thể xóa lịch stream đang live, hãy kết thúc stream trước"
      );
    }

    // Xóa lịch stream
    await this.findByIdAndDelete(scheduleId);

    return { message: "Lịch stream đã được xóa thành công" };
  } catch (error) {
    throw error;
  }
};

const Schedule = mongoose.model("Schedule", scheduleSchema);

module.exports = Schedule;
