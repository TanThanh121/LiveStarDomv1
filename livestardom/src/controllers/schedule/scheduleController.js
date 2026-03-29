const Schedule = require("../../models/Schedule");
const mongoose = require("mongoose");

async function create(req, res) {
  try {
    const {
      channel,
      title,
      description,
      scheduledStartTime,
      estimatedDuration,
      category,
      tags,
      isPublic,
      isRecurring,
      recurringPattern,
    } = req.body || {};

    if (!channel) {
      return res.status(400).json({ success: false, message: "Thiếu channel" });
    }
    if (!scheduledStartTime) {
      return res
        .status(400)
        .json({ success: false, message: "Thiếu thời gian bắt đầu" });
    }
    const payload = {
      channel,
      streamer: req.userId,
      title: String(title || "Stream"),
      description: String(description || ""),
      scheduledStartTime: new Date(scheduledStartTime),
      estimatedDuration: Number(estimatedDuration || 60),
      category: String(category || "other"),
      tags: Array.isArray(tags) ? tags : [],
      isPublic: isPublic !== undefined ? Boolean(isPublic) : true,
      isRecurring: Boolean(isRecurring),
      recurringPattern: recurringPattern || undefined,
    };
    const result = await Schedule.createSchedule(payload);
    try {
      const Follow = mongoose.model("Follow");
      const Notification = mongoose.model("Notification");
      const followers = await Follow.find({
        following: payload.channel,
        isActive: true,
        notifications: true,
      })
        .select("follower")
        .lean();
      const recipientIds = followers.map((f) => String(f.follower));
      if (recipientIds.length > 0) {
        const title = "Lịch stream mới";
        const content = `${String(
          result.title || "Stream"
        )} sẽ bắt đầu vào ${new Date(
          result.scheduledStartTime
        ).toLocaleString()}`;
        const bulk = await Notification.createBulkNotifications(recipientIds, {
          sender: req.userId,
          type: "other",
          title,
          content,
          relatedResource: {
            resourceType: "channel",
            resourceId: payload.channel,
          },
          metadata: { scheduleId: String(result._id) },
        });
        const io = req.app.get("io");
        if (io)
          for (const n of bulk.notifications) {
            io.to(`user:${String(n.recipient)}`).emit("notification", {
              id: String(n._id),
              type: n.type,
              title: n.title,
              content: n.content,
              createdAt: n.createdAt,
              relatedResource: n.relatedResource,
            });
          }
      }
    } catch {}
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getUpcoming(req, res) {
  try {
    const { limit, page, sort, category, tag } = req.query;
    const result = await Schedule.getUpcomingSchedules({
      limit,
      page,
      sort,
      category,
      tag,
    });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getByChannel(req, res) {
  try {
    const { limit, page, sort, includeCompleted } = req.query;
    const result = await Schedule.getSchedulesByChannel(req.params.id, {
      limit,
      page,
      sort,
      includeCompleted: includeCompleted === "true",
    });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getById(req, res) {
  try {
    const schedule = await Schedule.getScheduleById(req.params.id);
    res.json({ success: true, data: schedule });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
}

module.exports = { getUpcoming, getByChannel, getById, create };
