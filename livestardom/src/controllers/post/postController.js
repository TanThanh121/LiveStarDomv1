const mongoose = require("mongoose");
const Post = require("../../models/Post");
const Channel = require("../../models/Channel");
const { uploadPost } = require("../../middleware/upload");

async function getChannelPosts(req, res) {
  try {
    const { limit, page } = req.query;
    const { id } = req.params;
    const result = await Post.getPostsByChannel(id, { limit, page });
    res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getMyPosts(req, res) {
  try {
    const { limit, page } = req.query;
    const result = await Post.getPostsByUser(req.userId, { limit, page });
    res.json({ success: true, data: result.items, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

function createPost(req, res) {
  uploadPost(req, res, async function (err) {
    if (err) return res.status(400).json({ success: false, message: err.message });
    try {
      const channelId = req.params.id || req.body.channel;
      if (!channelId) return res.status(400).json({ success: false, message: "Thiếu channel" });
      const channel = await Channel.findById(channelId);
      if (!channel) return res.status(404).json({ success: false, message: "Không tìm thấy channel" });
      if (String(channel.owner) !== String(req.userId)) return res.status(403).json({ success: false, message: "Không có quyền tạo bài viết" });
      const files = req.files || [];
      const attachments = files.map((f) => `/uploads/posts/${f.filename}`);
      let type = "text";
      if (attachments.length > 0) {
        const video = attachments.find((a) => /\.(mp4|mov|webm|mkv)$/i.test(a));
        type = video ? "video" : "image";
      }
      const text = String(req.body.text || "");
      const p = await Post.createPost({ channel: channelId, author: req.userId, type, text, attachments });
      const full = await Post.findById(p._id).populate("author", "username displayName avatar");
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

module.exports = { getChannelPosts, getMyPosts, createPost, deletePost };

