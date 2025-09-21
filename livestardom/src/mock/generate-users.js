const mongoose = require("mongoose");
require("dotenv").config();
// Thay thế faker bằng @faker-js/faker
const { faker } = require("@faker-js/faker/locale/vi"); // Sử dụng locale tiếng Việt
const User = require("../models/User");

// Kết nối đến MongoDB
async function connectDB() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Kết nối MongoDB thành công!");
  } catch (error) {
    console.error("Lỗi kết nối MongoDB:", error.message);
    process.exit(1);
  }
}

// Hàm tạo dữ liệu mẫu cho 100 user
async function generateUsers(count = 100) {
  await connectDB();

  console.log(`Bắt đầu tạo ${count} user mẫu...`);
  const startTime = Date.now();

  const roles = ["user", "user", "user", "user", "moderator", "admin"]; // Tỷ lệ 4:1:1
  const createdUsers = [];

  try {
    for (let i = 0; i < count; i++) {
      const timestamp = Date.now() + i; // Đảm bảo giá trị unique

      // Sử dụng faker để tạo dữ liệu ngẫu nhiên
      const userData = {
        username: `user_${timestamp.toString().slice(-6)}${i}`,
        email: faker.internet.email(),
        password: "password123",
        displayName: faker.name.fullName(),
        bio: faker.lorem.paragraph(2),
        isStreamer: Math.random() > 0.7, // 30% là streamer
        isVerified: Math.random() > 0.8, // 20% đã xác thực
        role: roles[Math.floor(Math.random() * roles.length)], // Phân bổ role ngẫu nhiên
      };

      // Nếu là streamer, tạo streamKey
      if (userData.isStreamer) {
        userData.streamKey = `sk_${timestamp}_${i}`;
      }

      try {
        const newUser = await User.createUser(userData);
        createdUsers.push(newUser);
        console.log(`✅ Đã tạo user ${i + 1}/${count}: ${userData.username}`);
      } catch (error) {
        console.error(`❌ Lỗi khi tạo user ${i + 1}/${count}:`, error.message);
      }
    }

    const endTime = Date.now();
    console.log(`\n✅ Hoàn thành! Đã tạo ${createdUsers.length}/${count} user`);
    console.log(`⏱️ Thời gian thực hiện: ${(endTime - startTime) / 1000} giây`);
  } catch (error) {
    console.error("Lỗi trong quá trình tạo user:", error);
  } finally {
    // Đóng kết nối
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}

// Chạy hàm tạo user
generateUsers(100);
