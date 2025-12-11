const express = require("express");
const mongoose = require("mongoose");
const { authenticateToken } = require("../middleware/auth");
const { getChannelPosts, getMyPosts, createPost, deletePost } = require("../controllers/post/postController");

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
router.post("/channel/:id", authenticateToken, createPost);
router.delete("/:id", authenticateToken, validateObjectId, deletePost);

module.exports = router;

