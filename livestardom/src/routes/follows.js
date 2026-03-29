const express = require("express");
const mongoose = require("mongoose");
const { authenticateToken } = require("../middleware/auth");
const {
  followChannel,
  unfollowChannel,
  getMyFollowing,
  getFollowersOfChannel,
  checkFollowing,
  updateNotifications,
} = require("../controllers/follow/followController");

const router = express.Router();

function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ success: false, message: "ID không hợp lệ" });
  }
  next();
}

router.get("/me", authenticateToken, getMyFollowing);
router.get("/:id/followers", validateObjectId, getFollowersOfChannel);
router.get("/:id/check", authenticateToken, validateObjectId, checkFollowing);
router.post("/:id", authenticateToken, validateObjectId, followChannel);
router.delete("/:id", authenticateToken, validateObjectId, unfollowChannel);
router.put("/:id/notifications", authenticateToken, validateObjectId, updateNotifications);

module.exports = router;
