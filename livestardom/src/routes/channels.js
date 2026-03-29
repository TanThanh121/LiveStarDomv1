const express = require("express");
const router = express.Router();
const mongoose = require("mongoose");
const { authenticateToken } = require("../middleware/auth");
const {
  listChannels,
  getChannelById,
  getChannelByCustomURL,
  createChannel,
  updateChannel,
  deleteChannel,
  getMyChannel,
  getChannelViewers,
  uploadBanner,
} = require("../controllers/channel/channelController");

function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }
  next();
}

// Public routes
router.get("/", listChannels);
router.get("/@:customURL", getChannelByCustomURL);

// New: Lấy kênh của chính mình (đưa lên trước để tránh bị nuốt bởi :id)
router.get("/me", authenticateToken, getMyChannel);

// Sau cùng mới là get theo ID, giới hạn ID là ObjectId (24 hex)
router.get("/:id/viewers", validateObjectId, getChannelViewers);
router.get("/:id", validateObjectId, getChannelById);

// Protected routes
router.post("/", authenticateToken, createChannel);
router.put("/:id", authenticateToken, validateObjectId, updateChannel);
router.delete("/:id", authenticateToken, validateObjectId, deleteChannel);
router.post("/:id/banner", authenticateToken, validateObjectId, uploadBanner);

module.exports = router;
