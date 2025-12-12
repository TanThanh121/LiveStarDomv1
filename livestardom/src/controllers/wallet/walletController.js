const mongoose = require("mongoose");
const Wallet = require("../../models/Wallet");
const Donation = require("../../models/Donation");
const Subscription = require("../../models/Subscription");
const Chat = require("../../models/Chat");
const Stream = require("../../models/Stream");
const Channel = require("../../models/Channel");

async function getMyWallet(req, res) {
  try {
    const w = await Wallet.getOrCreateForUser(req.userId);
    res.json({
      success: true,
      data: { balance: w.balance, currency: w.currency },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function donate(req, res) {
  try {
    const { channelId, amount, note, anonymous } = req.body || {};
    const amt = Number(amount || 0);
    if (!channelId)
      return res
        .status(400)
        .json({ success: false, message: "Thiếu channelId" });
    if (!amt || amt <= 0)
      return res
        .status(400)
        .json({ success: false, message: "Số tiền không hợp lệ" });
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(channelId);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Channel không tồn tại" });
    const q = { user: req.userId, balance: { $gte: amt } };
    const u = { $inc: { balance: -amt } };
    const result = await Wallet.updateOne(q, u);
    if (result.modifiedCount !== 1)
      return res
        .status(400)
        .json({ success: false, message: "Số dư không đủ" });
    const d = await Donation.create({
      from: req.userId,
      toChannel: channel._id,
      amount: amt,
      note: note || "",
      anonymous: Boolean(anonymous),
    });
    await Wallet.getOrCreateForUser(channel.owner);
    await Wallet.updateOne({ user: channel.owner }, { $inc: { balance: amt } });
    try {
      const stream = await Stream.getStreamByChannel(channel._id);
      if (stream && stream.isLive) {
        const msg = await Chat.createMessage({
          stream: stream._id,
          user: req.userId,
          message: note || "",
          type: "donation",
          metadata: { amount: amt },
        });
        const full = await Chat.findById(msg._id).populate(
          "user",
          "username displayName avatar"
        );
        const data = {
          id: String(full?._id || ""),
          amount: amt,
          text: String(full?.message || ""),
          anonymous: Boolean(anonymous),
          user: {
            username: String(full?.user?.username || ""),
            displayName: String(full?.user?.displayName || ""),
            avatar: String(full?.user?.avatar || ""),
          },
        };
        const io = req.app.get("io");
        if (io)
          io.to(`chat:${String(stream._id)}`).emit("donation_alert", data);
      }
    } catch {}
    const w = await Wallet.findOne({ user: req.userId });
    res.json({
      success: true,
      data: { donation: d, balance: w?.balance ?? 0 },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function subscribe(req, res) {
  try {
    const { channelId, planId, planName, amount, durationDays, autoRenew } =
      req.body || {};
    const amt = Number(amount || 0);
    const days = Number(durationDays || 0);
    if (!channelId)
      return res
        .status(400)
        .json({ success: false, message: "Thiếu channelId" });
    if (!amt || amt <= 0)
      return res
        .status(400)
        .json({ success: false, message: "Số tiền không hợp lệ" });
    if (!days || days <= 0)
      return res
        .status(400)
        .json({ success: false, message: "Thời hạn không hợp lệ" });
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(channelId);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Channel không tồn tại" });
    const q = { user: req.userId, balance: { $gte: amt } };
    const u = { $inc: { balance: -amt } };
    const result = await Wallet.updateOne(q, u);
    if (result.modifiedCount !== 1)
      return res
        .status(400)
        .json({ success: false, message: "Số dư không đủ" });
    const now = new Date();
    const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    await Subscription.updateMany(
      { user: req.userId, channel: channel._id, active: true },
      { $set: { active: false } }
    );
    const sub = await Subscription.create({
      user: req.userId,
      channel: channel._id,
      planId: String(planId || ""),
      planName: String(planName || ""),
      amount: amt,
      start: now,
      expires,
      active: true,
      autoRenew: Boolean(autoRenew),
    });
    await Wallet.getOrCreateForUser(channel.owner);
    await Wallet.updateOne({ user: channel.owner }, { $inc: { balance: amt } });
    const w = await Wallet.findOne({ user: req.userId });
    res.json({
      success: true,
      data: { subscription: sub, balance: w?.balance ?? 0 },
    });
    try {
      const Notification = mongoose.model("Notification");
      const User = mongoose.model("User");
      const sender = await User.findById(req.userId).select(
        "username displayName"
      );
      const content = `${
        sender?.displayName || sender?.username || "Người dùng"
      } đã subscribe kênh của bạn`;
      const notif = await Notification.createNotification({
        recipient: channel.owner,
        sender: req.userId,
        type: "subscription",
        title: "Đăng ký mới",
        content,
        relatedResource: {
          resourceType: "subscription",
          resourceId: sub._id,
        },
        metadata: { channelId: String(channel._id) },
      });
      const io = req.app.get("io");
      if (io)
        io.to(`user:${String(channel.owner)}`).emit("notification", {
          id: String(notif._id),
          type: notif.type,
          title: notif.title,
          content: notif.content,
          createdAt: notif.createdAt,
          relatedResource: notif.relatedResource,
        });
    } catch {}
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getMySubscriptions(req, res) {
  try {
    const subs = await Subscription.find({
      user: req.userId,
      active: true,
    }).populate("channel", "name customURL banner");
    res.json({ success: true, data: subs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function cancelSubscription(req, res) {
  try {
    const channelId = req.params.channelId;
    if (!channelId)
      return res
        .status(400)
        .json({ success: false, message: "Thiếu channelId" });
    const sub = await Subscription.findOne({
      user: req.userId,
      channel: channelId,
      active: true,
    }).sort({ start: -1 });
    if (!sub)
      return res.status(404).json({
        success: false,
        message: "Không có subscription đang hoạt động",
      });
    sub.autoRenew = false;
    await sub.save();
    res.json({
      success: true,
      data: {
        subscription: sub,
        message: "Đã hủy tự gia hạn. Gói vẫn hoạt động đến hết hạn.",
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  getMyWallet,
  donate,
  subscribe,
  getMySubscriptions,
  cancelSubscription,
};

async function getMyOutgoingDonations(req, res) {
  try {
    const list = await Donation.find({ from: req.userId })
      .sort({ createdAt: -1 })
      .populate("toChannel", "name customURL banner");
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getMyIncomingDonations(req, res) {
  try {
    const channels = await Channel.find({ owner: req.userId }).select(
      "_id name customURL"
    );
    const ids = channels.map((c) => c._id);
    const list = await Donation.find({ toChannel: { $in: ids } })
      .sort({ createdAt: -1 })
      .populate("from", "username displayName avatar")
      .populate("toChannel", "name customURL");
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getMySubscribers(req, res) {
  try {
    const channels = await Channel.find({ owner: req.userId }).select(
      "_id name customURL"
    );
    const ids = channels.map((c) => c._id);
    const list = await Subscription.find({
      channel: { $in: ids },
      active: true,
    })
      .sort({ createdAt: -1 })
      .populate("user", "username displayName avatar")
      .populate("channel", "name customURL");
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports.getMyOutgoingDonations = getMyOutgoingDonations;
module.exports.getMyIncomingDonations = getMyIncomingDonations;
module.exports.getMySubscribers = getMySubscribers;
