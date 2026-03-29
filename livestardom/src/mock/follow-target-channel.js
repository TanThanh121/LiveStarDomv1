const mongoose = require("mongoose");
require("dotenv").config();
const Follow = require("../models/Follow");
const Channel = require("../models/Channel");
require("../models/User");

async function connectDB() {
  await mongoose.connect(process.env.MONGODB_URI);
}

async function main() {
  const targetId = process.argv[2];
  if (!targetId) {
    console.error("Thiếu channelId mục tiêu");
    process.exit(1);
  }
  try {
    await connectDB();
    const target = await Channel.findById(targetId);
    if (!target) {
      console.error("Không tìm thấy kênh mục tiêu");
      process.exit(1);
    }
    const channels = await Channel.find({ _id: { $ne: target._id } })
      .sort({ createdAt: -1 })
      .limit(10)
      .select("owner name customURL");
    let ok = 0;
    for (const ch of channels) {
      if (!ch.owner) continue;
      if (String(ch.owner) === String(target.owner)) continue;
      try {
        await Follow.createFollow({
          follower: ch.owner,
          following: target._id,
          notifications: true,
        });
        console.log(`Follow: owner ${ch.owner} -> ${target._id}`);
        ok++;
      } catch (e) {
        console.error(`Lỗi follow ${ch.owner}: ${e.message}`);
      }
    }
    console.log(
      `Đã tạo ${ok}/${channels.length} follows tới kênh ${
        target.customURL || target._id
      }`
    );
  } catch (err) {
    console.error("Lỗi:", err.message);
  } finally {
    await mongoose.connection.close();
  }
}

main();
