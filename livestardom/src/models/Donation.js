const mongoose = require("mongoose");

const donationSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    toChannel: { type: mongoose.Schema.Types.ObjectId, ref: "Channel", required: true },
    amount: { type: Number, required: true, min: 1 },
    note: { type: String, default: "" },
    anonymous: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Donation", donationSchema);

