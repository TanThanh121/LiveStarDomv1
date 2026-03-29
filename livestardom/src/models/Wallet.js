const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", unique: true, required: true },
    balance: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: "VND" },
  },
  { timestamps: true }
);

walletSchema.statics.getOrCreateForUser = async function (userId) {
  let w = await this.findOne({ user: userId });
  if (!w) w = await this.create({ user: userId, balance: 0 });
  return w;
};

module.exports = mongoose.model("Wallet", walletSchema);

