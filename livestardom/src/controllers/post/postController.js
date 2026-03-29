const mongoose = require("mongoose");
const Post = require("../../models/Post");
const Channel = require("../../models/Channel");
const { uploadPost } = require("../../middleware/upload");

async function getChannelPosts(req, res) {
  try {
    const { limit, page } = req.query;
    const { id } = req.params;
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(id);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    let requesterId = null;
    try {
      const authHeader = req.headers["authorization"] || "";
      const token = authHeader.split(" ")[1];
      if (token && process.env.JWT_SECRET) {
        const jwt = require("jsonwebtoken");
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        requesterId = decoded?.userId || null;
      }
    } catch (_) {}
    let publicOnly = true;
    if (requesterId) {
      const isOwner = String(channel.owner) === String(requesterId);
      if (isOwner) publicOnly = false;
      else {
        const Subscription = mongoose.model("Subscription");
        const now = new Date();
        const sub = await Subscription.findOne({
          user: requesterId,
          channel: channel._id,
          active: true,
          expires: { $gt: now },
        });
        publicOnly = !sub;
      }
    }
    const result = await Post.getPostsByChannel(id, {
      limit,
      page,
      publicOnly,
    });
    res.json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getMyPosts(req, res) {
  try {
    const { limit, page } = req.query;
    const result = await Post.getPostsByUser(req.userId, { limit, page });
    res.json({
      success: true,
      data: result.items,
      pagination: result.pagination,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

function createPost(req, res) {
  uploadPost(req, res, async function (err) {
    if (err)
      return res.status(400).json({ success: false, message: err.message });
    try {
      const channelId = req.params.id || req.body.channel;
      if (!channelId)
        return res
          .status(400)
          .json({ success: false, message: "Thiếu channel" });
      const channel = await Channel.findById(channelId);
      if (!channel)
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy channel" });
      if (String(channel.owner) !== String(req.userId))
        return res
          .status(403)
          .json({ success: false, message: "Không có quyền tạo bài viết" });
      const files = req.files || [];
      const attachments = files.map((f) => `/uploads/posts/${f.filename}`);
      let type = "text";
      if (attachments.length > 0) {
        const video = attachments.find((a) => /\.(mp4|mov|webm|mkv)$/i.test(a));
        type = video ? "video" : "image";
      }
      const text = String(req.body.text || "");
      const visibility =
        req.body.visibility === "private" ? "private" : "public";
      const p = await Post.createPost({
        channel: channelId,
        author: req.userId,
        type,
        text,
        attachments,
        visibility,
      });
      const full = await Post.findById(p._id).populate(
        "author",
        "username displayName avatar"
      );
      try {
        const Notification = mongoose.model("Notification");
        const Follow = mongoose.model("Follow");
        const Subscription = mongoose.model("Subscription");
        let recipientIds = [];
        if (visibility === "private") {
          const now = new Date();
          const subs = await Subscription.find({
            channel: channel._id,
            active: true,
            expires: { $gt: now },
          })
            .select("user")
            .lean();
          recipientIds = subs.map((s) => String(s.user));
        } else {
          const follows = await Follow.find({
            following: channel._id,
            isActive: true,
            notifications: true,
          })
            .select("follower")
            .lean();
          recipientIds = follows.map((f) => String(f.follower));
        }
        if (recipientIds.length > 0) {
          const title = "Bài viết mới";
          const preview = text.slice(0, 120);
          const content = preview
            ? `Bài viết: ${preview}${text.length > 120 ? "..." : ""}`
            : "Có bài viết mới được đăng";
          const bulk = await Notification.createBulkNotifications(
            recipientIds,
            {
              sender: req.userId,
              type: "other",
              title,
              content,
              relatedResource: {
                resourceType: "channel",
                resourceId: channel._id,
              },
              metadata: { postId: String(p._id), visibility },
            }
          );
          const io = req.app.get("io");
          if (io)
            for (const n of bulk.notifications) {
              io.to(`user:${String(n.recipient)}`).emit("notification", {
                id: String(n._id),
                type: n.type,
                title: n.title,
                content: n.content,
                createdAt: n.createdAt,
                relatedResource: n.relatedResource,
              });
            }
        }
      } catch {}
      res.status(201).json({ success: true, data: full });
    } catch (e) {
      res.status(400).json({ success: false, message: e.message });
    }
  });
}

async function deletePost(req, res) {
  try {
    const result = await Post.deletePost(req.params.id, req.userId);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function updatePost(req, res) {
  try {
    const { id } = req.params;
    const p = await Post.findById(id);
    if (!p || p.isDeleted)
      return res
        .status(404)
        .json({ success: false, message: "Bài viết không tồn tại" });
    const channel = await Channel.findById(p.channel);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    const isOwner = String(channel.owner) === String(req.userId);
    const isAuthor = String(p.author) === String(req.userId);
    if (!isOwner && !isAuthor)
      return res
        .status(403)
        .json({ success: false, message: "Không có quyền sửa bài viết" });
    const text = typeof req.body.text === "string" ? req.body.text : p.text;
    const visibility =
      req.body.visibility === "private" || req.body.visibility === "public"
        ? req.body.visibility
        : p.visibility;
    p.text = text;
    p.visibility = visibility;
    await p.save();
    const full = await Post.findById(p._id)
      .populate("author", "username displayName avatar")
      .populate("channel", "name customURL");
    res.json({ success: true, data: full });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function likePost(req, res) {
  try {
    const { id } = req.params;
    const p = await Post.findById(id).populate(
      "author",
      "username displayName avatar"
    );
    if (!p || p.isDeleted)
      return res
        .status(404)
        .json({ success: false, message: "Bài viết không tồn tại" });
    // Kiểm tra quyền xem nếu private
    if (p.visibility === "private") {
      const Channel = mongoose.model("Channel");
      const channel = await Channel.findById(p.channel);
      const isOwner = String(channel?.owner) === String(req.userId);
      if (!isOwner) {
        const Subscription = mongoose.model("Subscription");
        const now = new Date();
        const sub = await Subscription.findOne({
          user: req.userId,
          channel: p.channel,
          active: true,
          expires: { $gt: now },
        });
        if (!sub)
          return res.status(403).json({
            success: false,
            message: "Chỉ hội viên mới được tương tác",
          });
      }
    }
    const already = p.likedBy.some((u) => String(u) === String(req.userId));
    if (!already) {
      p.likedBy.push(req.userId);
      p.likes = p.likedBy.length;
      await p.save();
    }
    res.json({ success: true, data: p });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function unlikePost(req, res) {
  try {
    const { id } = req.params;
    const p = await Post.findById(id).populate(
      "author",
      "username displayName avatar"
    );
    if (!p || p.isDeleted)
      return res
        .status(404)
        .json({ success: false, message: "Bài viết không tồn tại" });
    const idx = p.likedBy.findIndex((u) => String(u) === String(req.userId));
    if (idx !== -1) {
      p.likedBy.splice(idx, 1);
      p.likes = p.likedBy.length;
      await p.save();
    }
    res.json({ success: true, data: p });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function addComment(req, res) {
  try {
    const { id } = req.params;
    const { text } = req.body || {};
    const t = String(text || "").trim();
    if (!t)
      return res
        .status(400)
        .json({ success: false, message: "Nội dung bình luận trống" });
    const p = await Post.findById(id);
    if (!p || p.isDeleted)
      return res
        .status(404)
        .json({ success: false, message: "Bài viết không tồn tại" });
    // Kiểm tra quyền xem nếu private
    if (p.visibility === "private") {
      const Channel = mongoose.model("Channel");
      const channel = await Channel.findById(p.channel);
      const isOwner = String(channel?.owner) === String(req.userId);
      if (!isOwner) {
        const Subscription = mongoose.model("Subscription");
        const now = new Date();
        const sub = await Subscription.findOne({
          user: req.userId,
          channel: p.channel,
          active: true,
          expires: { $gt: now },
        });
        if (!sub)
          return res.status(403).json({
            success: false,
            message: "Chỉ hội viên mới được tương tác",
          });
      }
    }
    p.comments.push({ user: req.userId, text: t });
    p.commentsCount = p.comments.length;
    await p.save();
    const full = await Post.findById(p._id)
      .populate("author", "username displayName avatar")
      .populate("comments.user", "username displayName avatar");
    res.status(201).json({ success: true, data: full });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function getLatestPosts(req, res) {
  try {
    const limit = Math.max(parseInt(req.query.limit || 10, 10), 1);
    const page = Math.max(parseInt(req.query.page || 1, 10), 1);
    const skip = (page - 1) * limit;
    const q = { isDeleted: false, visibility: "public" };
    const items = await Post.find(q)
      .populate("author", "username displayName avatar")
      .populate("channel", "name customURL")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    const total = await Post.countDocuments(q);
    res.json({
      success: true,
      data: items,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getFeedPosts(req, res) {
  try {
    const Follow = mongoose.model("Follow");
    const Subscription = mongoose.model("Subscription");
    const limit = Math.max(parseInt(req.query.limit || 10, 10), 1);
    const page = Math.max(parseInt(req.query.page || 1, 10), 1);
    const skip = (page - 1) * limit;
    const follows = await Follow.find({ follower: req.userId, isActive: true })
      .select("following")
      .lean();
    const channelIds = follows.map((f) => String(f.following)).filter(Boolean);
    if (!channelIds.length) {
      return res.json({
        success: true,
        data: [],
        pagination: { total: 0, page, limit, pages: 0 },
      });
    }
    const now = new Date();
    const subs = await Subscription.find({
      user: req.userId,
      channel: { $in: channelIds },
      active: true,
      expires: { $gt: now },
    })
      .select("channel")
      .lean();
    const subIds = subs.map((s) => String(s.channel));
    const q = {
      isDeleted: false,
      $or: [
        { visibility: "public", channel: { $in: channelIds } },
        { visibility: "private", channel: { $in: subIds } },
      ],
    };
    const items = await Post.find(q)
      .populate("author", "username displayName avatar")
      .populate("channel", "name customURL")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
    const total = await Post.countDocuments(q);
    res.json({
      success: true,
      data: items,
      pagination: { total, page, limit, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  getChannelPosts,
  getMyPosts,
  createPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  addComment,
  getLatestPosts,
  getFeedPosts,
};
