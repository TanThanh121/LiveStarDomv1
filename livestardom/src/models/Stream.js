const mongoose = require("mongoose");

const streamSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Tiêu đề stream là bắt buộc"],
      trim: true,
      maxlength: [100, "Tiêu đề stream không được vượt quá 100 ký tự"],
    },
    description: {
      type: String,
      maxlength: [1000, "Mô tả stream không được vượt quá 1000 ký tự"],
      default: "",
    },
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
    thumbnail: {
      type: String,
      default: "default-thumbnail.png",
    },
    category: {
      type: String,
      enum: [
        "just_chatting",
        "music_singing",
        "art_drawing",
        "food_cooking",
        "travel_outdoors",
        "science_technology",
        "education",
        "sports_fitness",
        "podcast_talk_show",
        "asmr",
        "entertainment",
        "irl_life",
        "movies_reaction",
        "beauty_fashion",
        "gaming",
        "other",
      ],
      default: "other",
    },
    subCategory: {
      type: String,
      enum: [
        "action",
        "adventure",
        "rpg",
        "fps",
        "moba",
        "battle_royale",
        "strategy",
        "simulation",
        "sports",
        "racing",
        "horror",
        "fighting",
        "indie",
        "retro",
      ],
      default: null,
    },
    tags: [
      {
        type: String,
        trim: true,
        maxlength: [20, "Tag không được vượt quá 20 ký tự"],
      },
    ],
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    isLive: {
      type: Boolean,
      default: true,
    },
    viewers: {
      type: Number,
      default: 0,
    },
    peakViewers: {
      type: Number,
      default: 0,
    },
    totalViews: {
      type: Number,
      default: 0,
    },
    streamPath: {
      type: String,
      required: [true, "Stream path là bắt buộc"],
    },
    streamKey: {
      type: String,
      required: [true, "Stream key là bắt buộc"],
    },
    quality: {
      type: String,
      enum: ["auto", "1080p", "720p", "480p", "360p", "240p"],
      default: "auto",
    },
    isRecorded: {
      type: Boolean,
      default: false,
    },
    recordingPath: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Virtual để lấy thông tin chat của stream
streamSchema.virtual("chats", {
  ref: "Chat",
  localField: "_id",
  foreignField: "stream",
});

// ===== CRUD OPERATIONS =====

// CREATE - Tạo stream mới
streamSchema.statics.createStream = async function (streamData) {
  try {
    // Kiểm tra xem channel có tồn tại không
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(streamData.channel);
    if (!channel) {
      throw new Error("Channel không tồn tại");
    }

    // Kiểm tra xem streamer có phải là chủ kênh không
    if (channel.owner.toString() !== streamData.streamer.toString()) {
      throw new Error("Streamer không phải là chủ kênh");
    }

    const existingLiveStream = await this.findOne({
      channel: streamData.channel,
      isLive: true,
    });
    if (existingLiveStream) throw new Error("Channel đã có stream đang live");

    // Tạo stream mới
    const stream = new this(streamData);

    // Validate trước khi lưu
    const validationError = stream.validateSync();
    if (validationError) {
      throw validationError;
    }

    // Lưu stream
    await stream.save();
    if (stream.isLive) {
      const User = mongoose.model("User");
      await User.findByIdAndUpdate(streamData.streamer, { isLive: true });
    }

    return stream;
  } catch (error) {
    throw error;
  }
};

streamSchema.statics.createPendingStream = async function (streamData) {
  const Channel = mongoose.model("Channel");
  const channel = await Channel.findById(streamData.channel);
  if (!channel) throw new Error("Channel không tồn tại");
  if (channel.owner.toString() !== streamData.streamer.toString())
    throw new Error("Streamer không phải là chủ kênh");
  const existingLiveStream = await this.findOne({
    channel: streamData.channel,
    isLive: true,
  });
  if (existingLiveStream) throw new Error("Channel đã có stream đang live");
  const stream = new this({
    ...streamData,
    isLive: false,
  });
  const validationError = stream.validateSync();
  if (validationError) throw validationError;
  await stream.save();
  return stream;
};

// READ - Lấy tất cả stream đang live
streamSchema.statics.getLiveStreams = async function (options = {}) {
  try {
    const { limit = 20, page = 1, category, sort = "-viewers" } = options;
    const skip = (page - 1) * limit;

    // Xây dựng query
    const query = { isLive: true };
    if (category && category !== "all") {
      query.category = category;
    }

    // Thực hiện query
    const streams = await this.find(query)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate("channel", "name customURL banner")
      .populate("streamer", "username displayName avatar");

    // Đếm tổng số stream
    const total = await this.countDocuments(query);

    return {
      streams,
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

// READ - Lấy stream theo ID
streamSchema.statics.getStreamById = async function (streamId) {
  try {
    const stream = await this.findById(streamId)
      .populate("channel", "name customURL banner description followers")
      .populate("streamer", "username displayName avatar bio");

    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    return stream;
  } catch (error) {
    throw error;
  }
};

// READ - Lấy stream theo channel
streamSchema.statics.getStreamByChannel = async function (channelId) {
  try {
    const stream = await this.findOne({ channel: channelId, isLive: true })
      .populate("channel", "name customURL banner description followers")
      .populate("streamer", "username displayName avatar bio");

    return stream; // Có thể null nếu channel không có stream đang live
  } catch (error) {
    throw error;
  }
};

// UPDATE - Cập nhật thông tin stream
streamSchema.statics.updateStream = async function (
  streamId,
  streamData,
  streamerId
) {
  try {
    // Tìm stream
    const stream = await this.findById(streamId);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    // Kiểm tra quyền (chỉ streamer mới được cập nhật)
    if (stream.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền cập nhật stream này");
    }

    // Loại bỏ các trường không được phép cập nhật
    const allowedUpdates = [
      "title",
      "description",
      "category",
      "subCategory",
      "tags",
      "thumbnail",
      "quality",
    ];
    Object.keys(streamData).forEach((key) => {
      if (!allowedUpdates.includes(key)) {
        delete streamData[key];
      }
    });

    // Cập nhật stream
    const updatedStream = await this.findByIdAndUpdate(streamId, streamData, {
      new: true,
      runValidators: true,
    })
      .populate("channel", "name customURL banner description followers")
      .populate("streamer", "username displayName avatar bio");

    return updatedStream;
  } catch (error) {
    throw error;
  }
};

// UPDATE - Kết thúc stream
streamSchema.statics.endStream = async function (streamId, streamerId) {
  try {
    // Tìm stream
    const stream = await this.findById(streamId);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    // Kiểm tra quyền (chỉ streamer mới được kết thúc)
    if (stream.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền kết thúc stream này");
    }

    // Kiểm tra xem stream có đang live không
    if (!stream.isLive) {
      throw new Error("Stream đã kết thúc");
    }

    // Cập nhật stream
    stream.isLive = false;
    stream.endedAt = new Date();
    await stream.save();

    // Cập nhật trạng thái isLive của user
    const User = mongoose.model("User");
    await User.findByIdAndUpdate(streamerId, { isLive: false });

    return stream;
  } catch (error) {
    throw error;
  }
};

// UPDATE - Tăng số lượng người xem
streamSchema.statics.increaseViewers = async function (streamId) {
  try {
    const stream = await this.findById(streamId);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    if (!stream.isLive) {
      throw new Error("Stream đã kết thúc");
    }

    stream.viewers += 1;
    stream.totalViews += 1;

    // Cập nhật peakViewers nếu cần
    if (stream.viewers > stream.peakViewers) {
      stream.peakViewers = stream.viewers;
    }

    await stream.save();

    // Cập nhật tổng lượt xem của channel
    const Channel = mongoose.model("Channel");
    await Channel.findByIdAndUpdate(stream.channel, {
      $inc: { totalViews: 1 },
    });

    return stream;
  } catch (error) {
    throw error;
  }
};

// UPDATE - Giảm số lượng người xem
streamSchema.statics.decreaseViewers = async function (streamId) {
  try {
    const stream = await this.findById(streamId);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    if (!stream.isLive) {
      return stream; // Không cần giảm nếu stream đã kết thúc
    }

    if (stream.viewers > 0) {
      stream.viewers -= 1;
      await stream.save();
    }

    return stream;
  } catch (error) {
    throw error;
  }
};

// DELETE - Xóa stream
streamSchema.statics.deleteStream = async function (streamId, streamerId) {
  try {
    // Tìm stream
    const stream = await this.findById(streamId);
    if (!stream) {
      throw new Error("Stream không tồn tại");
    }

    // Kiểm tra quyền (chỉ streamer mới được xóa)
    if (stream.streamer.toString() !== streamerId.toString()) {
      throw new Error("Bạn không có quyền xóa stream này");
    }

    // Xóa stream
    await this.findByIdAndDelete(streamId);

    // Nếu stream đang live, cập nhật trạng thái isLive của user
    if (stream.isLive) {
      const User = mongoose.model("User");
      await User.findByIdAndUpdate(streamerId, { isLive: false });
    }

    return { message: "Stream đã được xóa thành công" };
  } catch (error) {
    throw error;
  }
};

const Stream = mongoose.model("Stream", streamSchema);

module.exports = Stream;

streamSchema.statics.applyViewersDelta = async function (
  streamId,
  incDelta = 0,
  decDelta = 0
) {
  const s = await this.findById(streamId);
  if (!s) return null;
  if (!s.isLive) return s;
  const net = (incDelta || 0) - (decDelta || 0);
  let nextViewers = s.viewers + net;
  if (nextViewers < 0) nextViewers = 0;
  s.viewers = nextViewers;
  const addViews = incDelta || 0;
  s.totalViews += addViews;
  if (s.viewers > s.peakViewers) s.peakViewers = s.viewers;
  await s.save();
  if (addViews > 0) {
    const Channel = mongoose.model("Channel");
    await Channel.findByIdAndUpdate(s.channel, {
      $inc: { totalViews: addViews },
    });
  }
  return s;
};
