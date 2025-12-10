const mongoose = require("mongoose");
const Wallet = require("../../models/Wallet");
const Donation = require("../../models/Donation");
const Subscription = require("../../models/Subscription");

async function getMyWallet(req, res) {
  try {
    const w = await Wallet.getOrCreateForUser(req.userId);
    res.json({ success: true, data: { balance: w.balance, currency: w.currency } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function donate(req, res) {
  try {
    const { channelId, amount, note, anonymous } = req.body || {};
    const amt = Number(amount || 0);
    if (!channelId) return res.status(400).json({ success: false, message: "Thiếu channelId" });
    if (!amt || amt <= 0) return res.status(400).json({ success: false, message: "Số tiền không hợp lệ" });
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ success: false, message: "Channel không tồn tại" });
    const q = { user: req.userId, balance: { $gte: amt } };
    const u = { $inc: { balance: -amt } };
    const result = await Wallet.updateOne(q, u);
    if (result.modifiedCount !== 1) return res.status(400).json({ success: false, message: "Số dư không đủ" });
    const d = await Donation.create({ from: req.userId, toChannel: channel._id, amount: amt, note: note || "", anonymous: Boolean(anonymous) });
    const w = await Wallet.findOne({ user: req.userId });
    res.json({ success: true, data: { donation: d, balance: w?.balance ?? 0 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function subscribe(req, res) {
  try {
    const { channelId, planId, planName, amount, durationDays, autoRenew } = req.body || {};
    const amt = Number(amount || 0);
    const days = Number(durationDays || 0);
    if (!channelId) return res.status(400).json({ success: false, message: "Thiếu channelId" });
    if (!amt || amt <= 0) return res.status(400).json({ success: false, message: "Số tiền không hợp lệ" });
    if (!days || days <= 0) return res.status(400).json({ success: false, message: "Thời hạn không hợp lệ" });
    const Channel = mongoose.model("Channel");
    const channel = await Channel.findById(channelId);
    if (!channel) return res.status(404).json({ success: false, message: "Channel không tồn tại" });
    const q = { user: req.userId, balance: { $gte: amt } };
    const u = { $inc: { balance: -amt } };
    const result = await Wallet.updateOne(q, u);
    if (result.modifiedCount !== 1) return res.status(400).json({ success: false, message: "Số dư không đủ" });
    const now = new Date();
    const expires = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    await Subscription.updateMany({ user: req.userId, channel: channel._id, active: true }, { $set: { active: false } });
    const sub = await Subscription.create({ user: req.userId, channel: channel._id, planId: String(planId || ""), planName: String(planName || ""), amount: amt, start: now, expires, active: true, autoRenew: Boolean(autoRenew) });
    const w = await Wallet.findOne({ user: req.userId });
    res.json({ success: true, data: { subscription: sub, balance: w?.balance ?? 0 } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getMySubscriptions(req, res) {
  try {
    const subs = await Subscription.find({ user: req.userId, active: true }).populate("channel", "name customURL banner");
    res.json({ success: true, data: subs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { getMyWallet, donate, subscribe, getMySubscriptions };

