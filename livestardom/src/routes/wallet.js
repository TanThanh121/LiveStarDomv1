const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");
const { getMyWallet, donate, subscribe, getMySubscriptions } = require("../controllers/wallet/walletController");

router.get("/me", authenticateToken, getMyWallet);
router.post("/donate", authenticateToken, donate);
router.post("/subscribe", authenticateToken, subscribe);
router.get("/subscriptions", authenticateToken, getMySubscriptions);

module.exports = router;

