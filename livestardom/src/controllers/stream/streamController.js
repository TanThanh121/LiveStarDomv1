const Stream = require("../../models/Stream");
const { getCounts, incManual, decManual } = require("../../realtime/viewers");

async function createStream(req, res) {
  try {
    const data = { ...req.body, streamer: req.userId };
    const stream = await Stream.createStream(data);
    const sp = stream.streamPath || "";
    const key = stream.streamKey || sp.split("/").pop();
    const playbackUrl = key
      ? `http://localhost:8000/live/${key}/index.m3u8`
      : null;
    res.json({ success: true, data: { ...stream.toObject(), playbackUrl } });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function getLiveStreams(req, res) {
  try {
    const { limit, page, category, sort } = req.query;
    const result = await Stream.getLiveStreams({ limit, page, category, sort });
    const streams = (result.streams || []).map((s) => {
      const sp = s.streamPath || "";
      const key = s.streamKey || sp.split("/").pop();
      const playbackUrl = key
        ? `http://localhost:8000/live/${key}/index.m3u8`
        : null;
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
    const playbackUrl = key
      ? `http://localhost:8000/live/${key}/index.m3u8`
      : null;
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
    const playbackUrl = key
      ? `http://localhost:8000/live/${key}/index.m3u8`
      : null;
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
    const playbackUrl = key
      ? `http://localhost:8000/live/${key}/index.m3u8`
      : null;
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
    const playbackUrl = key
      ? `http://localhost:8000/live/${key}/index.m3u8`
      : null;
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
