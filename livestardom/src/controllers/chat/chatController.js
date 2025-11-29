const Chat = require("../../models/Chat");
const Stream = require("../../models/Stream");

async function getStreamMessages(req, res) {
  try {
    const { limit, page, sort } = req.query;
    const result = await Chat.getMessagesByStream(req.params.id, { limit, page, sort });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getUserMessages(req, res) {
  try {
    const { limit, page, sort } = req.query;
    const result = await Chat.getMessagesByUser(req.params.id, req.params.userId, { limit, page, sort });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function postMessage(req, res) {
  try {
    const payload = { stream: req.params.id, user: req.userId, message: req.body.message, type: req.body.type, metadata: req.body.metadata };
    const msg = await Chat.createMessage(payload);
    const full = await Chat.findById(msg._id).populate("user", "username avatar");
    const data = {
      id: String(full._id),
      text: String(full.message),
      user: {
        username: String(full.user?.username || "Khách"),
        avatar: String(full.user?.avatar || ""),
      },
    };
    const io = req.app.get("io");
    if (io) io.to(`chat:${req.params.id}`).emit("chat_message", data);
    res.status(201).json({ success: true, data });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function highlightMessage(req, res) {
  try {
    const msg = await Chat.highlightMessage(req.params.id, req.userId);
    const full = await Chat.findById(msg._id).populate("user", "username avatar");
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
    const result = await Chat.deleteAllMessagesByUser(req.params.id, req.params.userId, req.userId);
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

module.exports = { getStreamMessages, getUserMessages, postMessage, highlightMessage, deleteMessage, deleteUserMessages };

