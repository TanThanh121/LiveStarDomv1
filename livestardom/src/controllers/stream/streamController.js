const Stream = require("../../models/Stream");
const Channel = require("../../models/Channel");
const { getCounts, incManual, decManual } = require("../../realtime/viewers");

async function createStream(req, res) {
  try {
    const data = { ...req.body, streamer: req.userId };
    const stream = await Stream.createPendingStream(data);
    try {
      const channel = await Channel.findById(stream.channel);
      if (channel) {
        const ttlMinutes = parseInt(process.env.LIVE_ARM_TTL_MIN || "10", 10);
        channel.liveArmedUntil = new Date(Date.now() + ttlMinutes * 60 * 1000);
        await channel.save();
      }
    } catch {}
    const sp = stream.streamPath || "";
    const key = stream.streamKey || sp.split("/").pop();
    const origin = `${req.protocol}://${req.get("host")}`;
    const playbackUrl = key ? `${origin}/live/${key}/index.m3u8` : null;
    res.json({ success: true, data: { ...stream.toObject(), playbackUrl } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function getLiveStreams(req, res) {
  try {
    const { limit, page, category, sort } = req.query;
    const result = await Stream.getLiveStreams({ limit, page, category, sort });
    const origin = `${req.protocol}://${req.get("host")}`;
    const streams = (result.streams || []).map((s) => {
      const sp = s.streamPath || "";
      const key = s.streamKey || sp.split("/").pop();
      const playbackUrl = key ? `${origin}/live/${key}/index.m3u8` : null;
      return { ...s.toObject(), playbackUrl };
    });
    res.json({
      success: true,
      data: { streams, pagination: result.pagination },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getStreamById(req, res) {
  try {
    const stream = await Stream.getStreamById(req.params.id);
    const sp = stream.streamPath || "";
    const key = stream.streamKey || sp.split("/").pop();
    const origin = `${req.protocol}://${req.get("host")}`;
    const playbackUrl = key ? `${origin}/live/${key}/index.m3u8` : null;
    res.json({ success: true, data: { ...stream.toObject(), playbackUrl } });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
}

async function getStreamByChannel(req, res) {
  try {
    const stream = await Stream.getStreamByChannel(req.params.id);
    if (!stream) return res.json({ success: true, data: null });
    const sp = stream.streamPath || "";
    const key = stream.streamKey || sp.split("/").pop();
    const origin = `${req.protocol}://${req.get("host")}`;
    const playbackUrl = key ? `${origin}/live/${key}/index.m3u8` : null;
    res.json({ success: true, data: { ...stream.toObject(), playbackUrl } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function updateStream(req, res) {
  try {
    const stream = await Stream.updateStream(
      req.params.id,
      req.body,
      req.userId
    );
    const sp = stream.streamPath || "";
    const key = stream.streamKey || sp.split("/").pop();
    const origin = `${req.protocol}://${req.get("host")}`;
    const playbackUrl = key ? `${origin}/live/${key}/index.m3u8` : null;
    res.json({ success: true, data: { ...stream.toObject(), playbackUrl } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function endStream(req, res) {
  try {
    const stream = await Stream.endStream(req.params.id, req.userId);
    const sp = stream.streamPath || "";
    const key = stream.streamKey || sp.split("/").pop();
    const origin = `${req.protocol}://${req.get("host")}`;
    const playbackUrl = key ? `${origin}/live/${key}/index.m3u8` : null;
    try {
      const nms = req.app.get("nms");
      const sessions = nms && nms.__publishSessions;
      const sess = sessions ? sessions.get(String(key)) : null;
      if (sess) {
        try {
          sess.stop?.();
        } catch {}
        try {
          sess.reject?.();
        } catch {}
        try {
          sess.close?.();
        } catch {}
        try {
          sessions.delete(String(key));
        } catch {}
      }
      const channel = await Channel.findById(stream.channel);
      if (channel) {
        channel.liveArmedUntil = null;
        await channel.save();
      }
    } catch {}
    res.json({ success: true, data: { ...stream.toObject(), playbackUrl } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

module.exports = {
  createStream,
  getLiveStreams,
  getStreamById,
  getStreamByChannel,
  updateStream,
  endStream,
  getViewersCount,
  increaseViewersREST,
  decreaseViewersREST,
  armLive,
};

async function getViewersCount(req, res) {
  try {
    const { current, peak } = getCounts(req.params.id);
    res.json({ success: true, data: { current, peak } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function increaseViewersREST(req, res) {
  try {
    incManual(req.params.id);
    const { current, peak } = getCounts(req.params.id);
    res.json({ success: true, data: { current, peak } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function decreaseViewersREST(req, res) {
  try {
    decManual(req.params.id);
    const { current, peak } = getCounts(req.params.id);
    res.json({ success: true, data: { current, peak } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function armLive(req, res) {
  try {
    const channelId = req.body.channelId || req.params.channelId;
    if (!channelId)
      return res
        .status(400)
        .json({ success: false, message: "Thiếu channelId" });
    const channel = await Channel.findById(channelId);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    if (String(channel.owner) !== String(req.userId))
      return res
        .status(403)
        .json({ success: false, message: "Không có quyền" });
    const ttlMinutes = parseInt(process.env.LIVE_ARM_TTL_MIN || "10", 10);
    const until = new Date(Date.now() + ttlMinutes * 60 * 1000);
    channel.liveArmedUntil = until;
    await channel.save();
    res.json({ success: true, data: { liveArmedUntil: until } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}
