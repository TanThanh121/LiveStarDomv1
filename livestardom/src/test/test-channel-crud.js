const mongoose = require("mongoose");
require("dotenv").config();

// Import model Channel và User
const Channel = require("../models/Channel");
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

// Hàm chính để test các thao tác CRUD
async function testChannelCRUD() {
  await connectDB();

  try {
    // Tìm một user để làm chủ sở hữu kênh
    console.log("\n--- TÌM USER CHO CHANNEL ---");
    const users = await User.find().limit(1);
    if (users.length === 0) {
      console.log("Không tìm thấy user nào. Tạo user mới...");

      // Tạo user mới nếu không tìm thấy
      const timestamp = Date.now();
      const newUser = await User.createUser({
        username: `test_${timestamp.toString().slice(-8)}`,
        email: `test${timestamp}@example.com`,
        password: "password123",
        displayName: "Test User",
      });
      var ownerId = newUser._id;
    } else {
      var ownerId = users[0]._id;
    }
    console.log("Owner ID:", ownerId);

    // Tạo kênh mới
    console.log("\n--- CREATE CHANNEL ---");

    // Tạo instance của model nhưng chưa lưu
    const channelInstance = new Channel({
      owner: ownerId,
      name: `Test Channel ${Date.now()}`,
      description: "Kênh test cho CRUD operations",
      category: "gaming",
      tags: ["test", "demo"],
      customURL: `test-channel-${Date.now().toString().slice(-8)}`,
    });

    // Kiểm tra validation
    try {
      await channelInstance.validate();
      console.log("Validation thành công!");
    } catch (validationError) {
      console.error("Lỗi validation:", validationError);
      console.error(
        "Chi tiết lỗi:",
        JSON.stringify(validationError.errors, null, 2)
      );
      process.exit(1); // Dừng chương trình nếu validation thất bại
    }

    // Nếu validation thành công, tiếp tục lưu
    const timestamp = Date.now();
    const newChannel = await Channel.createChannel({
      owner: ownerId,
      name: `Test Channel ${timestamp.toString().slice(-8)}`,
      description: "Kênh test cho CRUD operations",
      category: "gaming",
      tags: ["test", "demo"],
      customURL: `test-${timestamp.toString().slice(-8)}`,
    });
    console.log("Channel đã được tạo thành công:", newChannel);

    // Lấy tất cả channels
    console.log("\n--- GET ALL CHANNELS ---");
    const result = await Channel.getAllChannels();
    console.log(`Tìm thấy ${result.channels.length} channels`);
    console.log("Thông tin phân trang:", result.pagination);

    // Lấy channel theo ID
    console.log("\n--- GET CHANNEL BY ID ---");
    // Sửa phương thức getChannelById trong phần test

    // Thay đổi dòng này:
    // const channel = await Channel.getChannelById(newChannel._id);

    // Thành dòng này (bỏ quáa việc populate currentStream):
    const channel = await Channel.findById(newChannel._id).populate(
      "owner",
      "username displayName avatar isVerified"
    );
    console.log("Channel được tìm thấy:", channel);

    // Lấy channel theo owner
    console.log("\n--- GET CHANNEL BY OWNER ---");
    const ownerChannel = await Channel.findByOwner(ownerId);
    console.log("Channel của owner:", ownerChannel);

    // Lấy channel theo custom URL
    console.log("\n--- GET CHANNEL BY CUSTOM URL ---");
    const urlChannel = await Channel.findByCustomURL(newChannel.customURL);
    console.log("Channel theo custom URL:", urlChannel);

    // Cập nhật channel
    console.log("\n--- UPDATE CHANNEL ---");
    const updatedChannel = await Channel.updateChannel(
      newChannel._id,
      {
        name: "Updated Test Channel",
        description: "Mô tả đã được cập nhật",
        category: "creative",
        tags: ["test", "demo", "updated"],
      },
      ownerId
    );
    console.log("Channel đã được cập nhật:", updatedChannel);

    // Tăng số lượng người theo dõi
    console.log("\n--- INCREASE FOLLOWERS ---");
    const channelWithMoreFollowers = await Channel.increaseFollowers(
      newChannel._id
    );
    console.log("Channel sau khi tăng followers:", channelWithMoreFollowers);

    // Tăng số lượт xem
    console.log("\n--- INCREASE VIEWS ---");
    const channelWithMoreViews = await Channel.increaseViews(newChannel._id);
    console.log("Channel sau khi tăng views:", channelWithMoreViews);

    // Xóa channel
    console.log("\n--- DELETE CHANNEL ---");
    const deleteResult = await Channel.deleteChannel(newChannel._id, ownerId);
    console.log("Kết quả xóa channel:", deleteResult);
  } catch (error) {
    console.error("Lỗi trong quá trình test CRUD:", error.message);

    // Hiển thị toàn bộ đối tượng lỗi
    console.error("Chi tiết đầy đủ về lỗi:", error);

    // Hiển thị chi tiết lỗi validation nếu có
    if (error.errors) {
      console.error(
        "Chi tiết lỗi validation:",
        JSON.stringify(error.errors, null, 2)
      );
    }

    // Hiển thị stack trace
    console.error("Stack trace:", error.stack);
  } finally {
    // Đóng kết nối
    await mongoose.connection.close();
    console.log("\nĐã đóng kết nối MongoDB");
  }
}

// Chạy test
testChannelCRUD();
