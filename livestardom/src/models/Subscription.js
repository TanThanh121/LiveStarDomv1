const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    channel: { type: mongoose.Schema.Types.ObjectId, ref: "Channel", required: true },
    planId: { type: String, default: "" },
    planName: { type: String, default: "" },
    amount: { type: Number, required: true, min: 1 },
    start: { type: Date, required: true },
    expires: { type: Date, required: true },
    active: { type: Boolean, default: true },
    autoRenew: { type: Boolean, default: false },
  },
  { timestamps: true }
);

subscriptionSchema.index({ user: 1, channel: 1, active: 1 });

module.exports = mongoose.model("Subscription", subscriptionSchema);

