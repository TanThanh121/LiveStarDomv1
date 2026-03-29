const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");
const { list, markRead, markAllRead, remove } = require("../controllers/notification/notificationController");

router.get("/", authenticateToken, list);
router.put("/:id/read", authenticateToken, markRead);
router.put("/read-all", authenticateToken, markAllRead);
router.delete("/:id", authenticateToken, remove);

module.exports = router;
