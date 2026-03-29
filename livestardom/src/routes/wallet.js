const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");
const {
  getMyWallet,
  donate,
  subscribe,
  getMySubscriptions,
  cancelSubscription,
  getMyOutgoingDonations,
  getMyIncomingDonations,
  getMySubscribers,
} = require("../controllers/wallet/walletController");

router.get("/me", authenticateToken, getMyWallet);
router.post("/donate", authenticateToken, donate);
router.post("/subscribe", authenticateToken, subscribe);
router.get("/subscriptions", authenticateToken, getMySubscriptions);
router.put(
  "/subscriptions/:channelId/cancel",
  authenticateToken,
  cancelSubscription
);
router.get("/donations/outgoing", authenticateToken, getMyOutgoingDonations);
router.get("/donations/incoming", authenticateToken, getMyIncomingDonations);
router.get("/subscribers", authenticateToken, getMySubscribers);

module.exports = router;
