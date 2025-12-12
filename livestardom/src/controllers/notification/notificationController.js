const Notification = require("../../models/Notification");

async function list(req, res) {
  try {
    const limit = Math.max(parseInt(req.query.limit || 20, 10), 1);
    const skip = Math.max(parseInt(req.query.skip || 0, 10), 0);
    const unreadOnly = req.query.unreadOnly === "true";
    const type = req.query.type || null;
    const result = await Notification.getNotificationsForUser(req.userId, {
      limit,
      skip,
      unreadOnly,
      type,
    });
    res.json({ success: true, data: result.notifications, pagination: result.pagination });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function markRead(req, res) {
  try {
    const id = req.params.id;
    const n = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.userId },
      { read: true },
      { new: true }
    );
    if (!n) return res.status(404).json({ success: false, message: "Không tìm thấy thông báo" });
    res.json({ success: true, data: n });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function markAllRead(req, res) {
  try {
    const result = await Notification.markAllAsRead(req.userId);
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function remove(req, res) {
  try {
    const id = req.params.id;
    const ok = await Notification.deleteNotification(id, req.userId);
    res.json({ success: true, data: ok });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { list, markRead, markAllRead, remove };
