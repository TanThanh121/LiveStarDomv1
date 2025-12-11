const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");
const {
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
  uploadThumbnail,
} = require("../controllers/stream/streamController");

router.post("/", authenticateToken, createStream);
router.get("/live", getLiveStreams);
router.get("/:id", getStreamById);
router.get("/channel/:id", getStreamByChannel);
router.put("/:id", authenticateToken, updateStream);
router.put("/:id/end", authenticateToken, endStream);
router.get("/:id/viewers", getViewersCount);
router.post("/:id/viewers/increase", increaseViewersREST);
router.post("/:id/viewers/decrease", decreaseViewersREST);
router.put("/arm", authenticateToken, armLive);
router.post("/:id/thumbnail", authenticateToken, uploadThumbnail);

module.exports = router;
