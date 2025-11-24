const Stream = require("../../models/Stream");

async function createStream(req, res) {
  try {
    const data = { ...req.body, streamer: req.userId };
    const stream = await Stream.createStream(data);
    res.json({ success: true, data: stream });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function getLiveStreams(req, res) {
  try {
    const { limit, page, category, sort } = req.query;
    const result = await Stream.getLiveStreams({ limit, page, category, sort });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getStreamById(req, res) {
  try {
    const stream = await Stream.getStreamById(req.params.id);
    res.json({ success: true, data: stream });
  } catch (error) {
    res.status(404).json({ success: false, message: error.message });
  }
}

async function getStreamByChannel(req, res) {
  try {
    const stream = await Stream.getStreamByChannel(req.params.id);
    res.json({ success: true, data: stream });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function updateStream(req, res) {
  try {
    const stream = await Stream.updateStream(req.params.id, req.body, req.userId);
    res.json({ success: true, data: stream });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

async function endStream(req, res) {
  try {
    const stream = await Stream.endStream(req.params.id, req.userId);
    res.json({ success: true, data: stream });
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
};

