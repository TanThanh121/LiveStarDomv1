const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    channel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Channel",
      required: true,
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: { type: String, enum: ["text", "image", "video"], default: "text" },
    text: { type: String, default: "", trim: true, maxlength: 5000 },
    attachments: [{ type: String }],
    visibility: {
      type: String,
      enum: ["public", "private"],
      default: "public",
    },
    isPinned: { type: Boolean, default: false },
    isDeleted: { type: Boolean, default: false },
    likes: { type: Number, default: 0 },
    commentsCount: { type: Number, default: 0 },
    likedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
        text: { type: String, required: true, trim: true, maxlength: 1000 },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

postSchema.index({ channel: 1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ channel: 1, visibility: 1, createdAt: -1 });

postSchema.statics.createPost = async function (data) {
  const Channel = mongoose.model("Channel");
  const channel = await Channel.findById(data.channel);
  if (!channel) throw new Error("Channel không tồn tại");
  if (String(channel.owner) !== String(data.author))
    throw new Error("Không có quyền tạo bài viết cho channel này");
  const p = new this(data);
  const validationError = p.validateSync();
  if (validationError) throw validationError;
  await p.save();
  return p;
};

postSchema.statics.getPostsByChannel = async function (channelId, opts = {}) {
  const limit = Math.max(parseInt(opts.limit || 10, 10), 1);
  const page = Math.max(parseInt(opts.page || 1, 10), 1);
  const skip = (page - 1) * limit;
  const q = { channel: channelId, isDeleted: false };
  if (opts.publicOnly) q.visibility = "public";
  const items = await this.find(q)
    .populate("author", "username displayName avatar")
    .populate("comments.user", "username displayName avatar")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await this.countDocuments(q);
  return {
    items,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  };
};

postSchema.statics.getPostsByUser = async function (userId, opts = {}) {
  const limit = Math.max(parseInt(opts.limit || 10, 10), 1);
  const page = Math.max(parseInt(opts.page || 1, 10), 1);
  const skip = (page - 1) * limit;
  const q = { author: userId, isDeleted: false };
  const items = await this.find(q)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
  const total = await this.countDocuments(q);
  return {
    items,
    pagination: { total, page, limit, pages: Math.ceil(total / limit) },
  };
};

postSchema.statics.deletePost = async function (postId, actorId) {
  const p = await this.findById(postId);
  if (!p) throw new Error("Bài viết không tồn tại");
  const User = mongoose.model("User");
  const u = await User.findById(actorId);
  if (!u) throw new Error("User không tồn tại");
  const isAuthor = String(p.author) === String(actorId);
  const isModerator = u.role === "moderator" || u.role === "admin";
  if (!isAuthor && !isModerator)
    throw new Error("Bạn không có quyền xóa bài viết này");
  p.isDeleted = true;
  await p.save();
  return { message: "Đã xóa bài viết" };
};

const Post = mongoose.model("Post", postSchema);

module.exports = Post;
