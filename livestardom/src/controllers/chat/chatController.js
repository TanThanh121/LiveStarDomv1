const Chat = require("../../models/Chat");
const Stream = require("../../models/Stream");
const Subscription = require("../../models/Subscription");
const rateLimits = new Map();
const FREE_INTERVAL_MS = 10000;

async function getStreamMessages(req, res) {
  try {
    const { limit, page, sort } = req.query;
    const streamId = req.params.id;
    const result = await Chat.getMessagesByStream(streamId, {
      limit,
      page,
      sort,
    });
    const s = await Stream.findById(streamId).select("channel");
    let vipSet = new Set();
    if (s) {
      const userIds = Array.from(
        new Set(result.messages.map((m) => String(m.user?._id || m.user)))
      );
      if (userIds.length) {
        const now = new Date();
        const subs = await Subscription.find({
          channel: s.channel,
          active: true,
          expires: { $gt: now },
          user: { $in: userIds },
        })
          .select("user")
          .lean();
        vipSet = new Set(subs.map((x) => String(x.user)));
      }
    }
    const enriched = result.messages.map((m) => ({
      _id: m._id,
      message: m.message,
      user: m.user,
      isVip: vipSet.has(String(m.user?._id || m.user)),
      createdAt: m.createdAt,
    }));
    res.json({
      success: true,
      data: { messages: enriched, pagination: result.pagination },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getUserMessages(req, res) {
  try {
    const { limit, page, sort } = req.query;
    const result = await Chat.getMessagesByUser(
      req.params.id,
      req.params.userId,
      { limit, page, sort }
    );
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function postMessage(req, res) {
  try {
    const streamId = req.params.id;
    const userId = req.userId;
    const s = await Stream.findById(streamId).select("channel streamer isLive");
    if (!s)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy stream" });
    const isStreamer = String(s.streamer) === String(userId);
    const isModerator =
      req.user?.role === "moderator" || req.user?.role === "admin";
    let isVip = false;
    try {
      const now = new Date();
      isVip = !!(await Subscription.findOne({
        user: userId,
        channel: s.channel,
        active: true,
        expires: { $gt: now },
      }).lean());
    } catch (_) {
      isVip = false;
    }
    if (!isVip && !isStreamer && !isModerator) {
      const key = `${streamId}:${userId}`;
      const last = rateLimits.get(key) || 0;
      const now = Date.now();
      if (now - last < FREE_INTERVAL_MS) {
        return res
          .status(429)
          .json({ success: false, message: "Bạn đang gửi quá nhanh" });
      }
      rateLimits.set(key, now);
    }
    const payload = {
      stream: streamId,
      user: userId,
      message: req.body.message,
      type: req.body.type,
      metadata: req.body.metadata,
    };
    const msg = await Chat.createMessage(payload);
    const full = await Chat.findById(msg._id).populate(
      "user",
      "username avatar"
    );
    const data = {
      id: String(full._id),
      text: String(full.message),
      user: {
        username: String(full.user?.username || "Khách"),
        avatar: String(full.user?.avatar || ""),
      },
      isVip: !!(isVip || isStreamer || isModerator),
    };
    const io = req.app.get("io");
    if (io) io.to(`chat:${streamId}`).emit("chat_message", data);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function highlightMessage(req, res) {
  try {
    const msg = await Chat.highlightMessage(req.params.id, req.userId);
    const full = await Chat.findById(msg._id).populate(
      "user",
      "username avatar"
    );
    const data = {
      id: String(full._id),
      text: String(full.message),
      user: {
        username: String(full.user?.username || "Khách"),
        avatar: String(full.user?.avatar || ""),
      },
    };
    const io = req.app.get("io");
    if (io) io.to(`chat:${msg.stream}`).emit("chat_highlight", data);
    res.json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function deleteMessage(req, res) {
  try {
    const result = await Chat.deleteMessage(req.params.id, req.userId);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function deleteUserMessages(req, res) {
  try {
    const result = await Chat.deleteAllMessagesByUser(
      req.params.id,
      req.params.userId,
      req.userId
    );
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

function serialize(m) {
  return {
    id: m._id,
    stream: String(m.stream),
    user: String(m.user),
    message: m.message,
    type: m.type,
    metadata: m.metadata || {},
    isHighlighted: !!m.isHighlighted,
    createdAt: m.createdAt,
  };
}

module.exports = {
  getStreamMessages,
  getUserMessages,
  postMessage,
  highlightMessage,
  deleteMessage,
  deleteUserMessages,
};
