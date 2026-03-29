const mongoose = require("mongoose");
const Follow = require("../../models/Follow");
const Channel = require("../../models/Channel");
const Notification = require("../../models/Notification");

async function followChannel(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId;

    const channel = await Channel.findById(id);
    if (!channel) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    }
    if (channel.owner.toString() === userId.toString()) {
      return res
        .status(400)
        .json({
          success: false,
          message: "Không thể theo dõi kênh của chính mình",
        });
    }

    const notifications =
      typeof req.body?.notifications === "boolean"
        ? req.body.notifications
        : true;
    const follow = await Follow.createFollow({
      follower: userId,
      following: id,
      notifications,
    });
    try {
      const User = mongoose.model("User");
      const sender = await User.findById(userId).select(
        "username displayName"
      );
      const content = `${sender?.displayName || sender?.username || "Người dùng"} đã theo dõi kênh của bạn`;
      const notif = await Notification.createNotification({
        recipient: channel.owner,
        sender: userId,
        type: "new_follower",
        title: "Người theo dõi mới",
        content,
        relatedResource: { resourceType: "channel", resourceId: channel._id },
      });
      const io = req.app.get("io");
      if (io)
        io
          .to(`user:${String(channel.owner)}`)
          .emit("notification", {
            id: String(notif._id),
            type: notif.type,
            title: notif.title,
            content: notif.content,
            createdAt: notif.createdAt,
            relatedResource: notif.relatedResource,
          });
    } catch {}
    res.status(201).json({ success: true, data: follow });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

async function unfollowChannel(req, res) {
  try {
    const { id } = req.params;
    const userId = req.userId;
    const channel = await Channel.findById(id);
    if (!channel) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    }
    const result = await Follow.unfollow(userId, id);
    res.json({ success: true, data: result });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

async function getMyFollowing(req, res) {
  try {
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.max(parseInt(limit, 10) || 10, 1);
    const result = await Follow.getFollowingByUser(
      req.userId,
      pageNum,
      limitNum
    );
    res.json({
      success: true,
      data: result.follows,
      pagination: result.pagination,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

async function getFollowersOfChannel(req, res) {
  try {
    const { id } = req.params;
    const { page = 1, limit = 10 } = req.query;
    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.max(parseInt(limit, 10) || 10, 1);
    const channel = await Channel.findById(id);
    if (!channel) {
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    }
    const result = await Follow.getFollowersByChannel(id, pageNum, limitNum);
    res.json({
      success: true,
      data: result.follows,
      pagination: result.pagination,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

async function checkFollowing(req, res) {
  try {
    const { id } = req.params;
    const isFollowing = await Follow.checkFollowing(req.userId, id);
    res.json({ success: true, data: { isFollowing } });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

async function updateNotifications(req, res) {
  try {
    const { id } = req.params;
    const { notifications } = req.body;
    if (typeof notifications !== "boolean") {
      return res
        .status(400)
        .json({ success: false, message: "notifications phải là boolean" });
    }
    const follow = await Follow.updateNotifications(
      req.userId,
      id,
      notifications
    );
    res.json({ success: true, data: follow });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

module.exports = {
  followChannel,
  unfollowChannel,
  getMyFollowing,
  getFollowersOfChannel,
  checkFollowing,
  updateNotifications,
};
