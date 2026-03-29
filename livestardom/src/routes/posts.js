const express = require("express");
const mongoose = require("mongoose");
const { authenticateToken } = require("../middleware/auth");
const {
  getChannelPosts,
  getMyPosts,
  createPost,
  deletePost,
  likePost,
  unlikePost,
  addComment,
  getLatestPosts,
  getFeedPosts,
  updatePost,
} = require("../controllers/post/postController");

const router = express.Router();

function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (id && !mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }
  next();
}

router.get("/channel/:id", validateObjectId, getChannelPosts);
router.get("/me", authenticateToken, getMyPosts);
router.get("/latest", getLatestPosts);
router.get("/feed", authenticateToken, getFeedPosts);
router.post("/channel/:id", authenticateToken, createPost);
router.put("/:id", authenticateToken, validateObjectId, updatePost);
router.delete("/:id", authenticateToken, validateObjectId, deletePost);
router.post("/:id/like", authenticateToken, validateObjectId, likePost);
router.delete("/:id/like", authenticateToken, validateObjectId, unlikePost);
router.post("/:id/comments", authenticateToken, validateObjectId, addComment);

module.exports = router;
