const mongoose = require("mongoose");
require("dotenv").config();

// Import các model cần thiết
const Follow = require("../models/Follow");
const User = require("../models/User");
const Channel = require("../models/Channel");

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
async function testFollowCRUD() {
  await connectDB();

  try {
    // Tìm hoặc tạo user để làm người theo dõi
    console.log("\n--- TÌM USER LÀM NGƯỜI THEO DÕI ---");
    const users = await User.find().limit(1);
    if (users.length === 0) {
      console.log("Không tìm thấy user nào. Tạo user mới...");

      // Tạo user mới nếu không tìm thấy
      const timestamp = Date.now();
      const newUser = await User.createUser({
        username: `follower_${timestamp.toString().slice(-8)}`,
        email: `follower${timestamp}@example.com`,
        password: "password123",
        displayName: "Follower User",
      });
      var followerId = newUser._id;
    } else {
      var followerId = users[0]._id;
    }
    console.log("Follower ID:", followerId);

    // Tìm hoặc tạo channel để theo dõi
    console.log("\n--- TÌM CHANNEL ĐỂ THEO DÕI ---");
    const channels = await Channel.find().limit(1);
    if (channels.length === 0) {
      console.log("Không tìm thấy channel nào. Tạo channel mới...");

      // Tìm một user khác để làm chủ sở hữu kênh
      const ownerUsers = await User.find({ _id: { $ne: followerId } }).limit(1);
      let ownerId;

      if (ownerUsers.length === 0) {
        // Tạo user mới làm chủ sở hữu kênh
        const timestamp = Date.now();
        const newOwner = await User.createUser({
          username: `owner_${timestamp.toString().slice(-8)}`,
          email: `owner${timestamp}@example.com`,
          password: "password123",
          displayName: "Channel Owner",
        });
        ownerId = newOwner._id;
      } else {
        ownerId = ownerUsers[0]._id;
      }

      // Tạo channel mới
      const timestamp = Date.now();
      const newChannel = await Channel.createChannel({
        owner: ownerId,
        name: `Test Channel ${timestamp.toString().slice(-8)}`,
        description: "Kênh test cho CRUD operations",
        category: "gaming",
        tags: ["test", "demo"],
        customURL: `test-${timestamp.toString().slice(-8)}`,
      });
      var channelId = newChannel._id;
    } else {
      var channelId = channels[0]._id;
    }
    console.log("Channel ID:", channelId);

    // CREATE - Tạo follow mới
    console.log("\n--- CREATE FOLLOW ---");
    const newFollow = await Follow.createFollow({
      follower: followerId,
      following: channelId,
      notifications: true,
    });
    console.log("Follow đã được tạo thành công:", newFollow);

    // READ - Lấy danh sách kênh mà người dùng đang theo dõi
    console.log("\n--- GET FOLLOWING BY USER ---");
    const followingResult = await Follow.getFollowingByUser(followerId);
    console.log(
      `Người dùng đang theo dõi ${followingResult.follows.length} kênh`
    );
    console.log("Thông tin phân trang:", followingResult.pagination);

    // READ - Lấy danh sách người dùng đang theo dõi kênh
    console.log("\n--- GET FOLLOWERS BY CHANNEL ---");
    const followersResult = await Follow.getFollowersByChannel(channelId);
    console.log(`Kênh có ${followersResult.follows.length} người theo dõi`);
    console.log("Thông tin phân trang:", followersResult.pagination);

    // READ - Kiểm tra xem người dùng có đang theo dõi kênh không
    console.log("\n--- CHECK FOLLOWING ---");
    const isFollowing = await Follow.checkFollowing(followerId, channelId);
    console.log("Người dùng có đang theo dõi kênh:", isFollowing);

    // UPDATE - Cập nhật thông báo
    console.log("\n--- UPDATE NOTIFICATIONS ---");
    const updatedFollow = await Follow.updateNotifications(
      followerId,
      channelId,
      false
    );
    console.log("Follow sau khi cập nhật thông báo:", updatedFollow);

    // DELETE - Hủy theo dõi (soft delete)
    console.log("\n--- UNFOLLOW ---");
    const unfollowResult = await Follow.unfollow(followerId, channelId);
    console.log("Kết quả hủy theo dõi:", unfollowResult);

    // Kiểm tra lại sau khi unfollow
    console.log("\n--- CHECK FOLLOWING AFTER UNFOLLOW ---");
    const isStillFollowing = await Follow.checkFollowing(followerId, channelId);
    console.log("Người dùng có còn đang theo dõi kênh:", isStillFollowing);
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
testFollowCRUD();
