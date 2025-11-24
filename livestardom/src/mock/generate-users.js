const mongoose = require("mongoose");
require("dotenv").config();
const { faker } = require("@faker-js/faker/locale/vi");
const User = require("../models/User");
const Channel = require("../models/Channel");

async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Kết nối MongoDB thành công!");
  } catch (error) {
    console.error("Lỗi kết nối MongoDB:", error.message);
    process.exit(1);
  }
}

async function generateUsersAndChannels(usersCount = 10, channelsCount = 10) {
  await connectDB();
  console.log(`Bắt đầu tạo ${usersCount} user và ${channelsCount} kênh...`);
  const startTime = Date.now();

  const roles = ["user", "user", "user", "user", "moderator", "admin"];
  const categories = ["gaming", "irl", "music", "creative", "esports", "other"];
  const createdUsers = [];
  const createdChannels = [];

  try {
    for (let i = 0; i < usersCount; i++) {
      const ts = Date.now() + i;
      const uname = `user_${ts.toString().slice(-6)}${i}`;
      const userData = {
        username: uname,
        email: `${uname}@example.com`,
        password: "password123",
        displayName: faker.person.fullName(),
        bio: faker.lorem.paragraph(1),
        isStreamer: true,
        isVerified: Math.random() > 0.8,
        role: roles[Math.floor(Math.random() * roles.length)],
        streamKey: `sk_${ts}_${i}`,
      };
      try {
        const newUser = await User.createUser(userData);
        createdUsers.push(newUser);
        console.log(`Đã tạo user ${i + 1}/${usersCount}: ${uname}`);
      } catch (error) {
        console.error(
          `Lỗi khi tạo user ${i + 1}/${usersCount}:`,
          error.message
        );
      }
    }

    for (let i = 0; i < channelsCount; i++) {
      const owner = createdUsers[i % createdUsers.length];
      const ts = Date.now() + i;
      const curl = `ch_${owner.username}_${ts
        .toString()
        .slice(-6)}`.toLowerCase();
      const channelData = {
        owner: owner._id,
        name: `Kênh ${owner.username}`,
        description: faker.lorem.sentence(),
        banner: "default-banner.png",
        category: categories[Math.floor(Math.random() * categories.length)],
        tags: ["demo", owner.username.slice(0, 8)],
        customURL: curl,
      };
      try {
        const newChannel = await Channel.createChannel(channelData);
        createdChannels.push(newChannel);
        console.log(
          `Đã tạo kênh ${i + 1}/${channelsCount}: ${newChannel.name} (${
            newChannel.customURL
          })`
        );
      } catch (error) {
        console.error(
          `Lỗi khi tạo kênh ${i + 1}/${channelsCount}:`,
          error.message
        );
      }
    }

    const endTime = Date.now();
    console.log(
      `\nHoàn thành! Đã tạo ${createdUsers.length}/${usersCount} user và ${createdChannels.length}/${channelsCount} kênh`
    );
    console.log(`Thời gian thực hiện: ${(endTime - startTime) / 1000} giây`);
  } catch (error) {
    console.error("Lỗi trong quá trình tạo dữ liệu:", error);
  } finally {
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}

generateUsersAndChannels(10, 10);
