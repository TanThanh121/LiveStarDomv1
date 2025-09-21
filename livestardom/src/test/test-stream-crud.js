const mongoose = require("mongoose");
require("dotenv").config();

// Import các model cần thiết
const Stream = require("../models/Stream");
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
async function testStreamCRUD() {
  await connectDB();

  try {
    // Tìm một user để làm streamer
    console.log("\n--- TÌM USER CHO STREAMER ---");
    const users = await User.find().limit(1);
    if (users.length === 0) {
      console.log("Không tìm thấy user nào. Tạo user mới...");

      // Tạo user mới nếu không tìm thấy
      const timestamp = Date.now();
      const newUser = await User.createUser({
        username: `test_${timestamp.toString().slice(-8)}`,
        email: `test${timestamp}@example.com`,
        password: "password123",
        displayName: "Test Streamer",
        isStreamer: true,
        streamKey: `sk_${timestamp}`,
      });
      var streamerId = newUser._id;
    } else {
      var streamerId = users[0]._id;
      // Cập nhật user thành streamer nếu chưa phải
      await User.findByIdAndUpdate(streamerId, {
        isStreamer: true,
        streamKey: `sk_${Date.now()}`,
      });
    }
    console.log("Streamer ID:", streamerId);

    // Tìm hoặc tạo channel cho streamer
    console.log("\n--- TÌM HOẶC TẠO CHANNEL ---");
    let channel = await Channel.findOne({ owner: streamerId });

    if (!channel) {
      console.log("Không tìm thấy channel. Tạo channel mới...");
      channel = await Channel.createChannel({
        owner: streamerId,
        name: `Test Channel ${Date.now()}`,
        description: "Channel cho test stream",
        category: "gaming",
        tags: ["test", "gaming"],
        customURL: `test_${Date.now().toString().slice(-8)}`,
      });
    }
    console.log("Channel ID:", channel._id);

    // Tạo stream mới
    console.log("\n--- CREATE STREAM ---");
    const streamData = {
      title: `Test Stream ${Date.now()}`,
      description: "Stream để test các chức năng CRUD",
      channel: channel._id,
      streamer: streamerId,
      category: "gaming",
      tags: ["test", "gameplay"],
      streamPath: `/live/${streamerId}`,
      streamKey: `sk_${Date.now()}`,
    };

    const newStream = await Stream.createStream(streamData);
    console.log("Stream mới được tạo:", {
      id: newStream._id,
      title: newStream.title,
      isLive: newStream.isLive,
    });

    // Lấy danh sách stream đang live
    console.log("\n--- GET LIVE STREAMS ---");
    const liveStreams = await Stream.getLiveStreams({ limit: 5 });
    console.log(`Tìm thấy ${liveStreams.streams.length} stream đang live`);
    console.log("Thông tin phân trang:", liveStreams.pagination);

    // Lấy stream theo ID
    console.log("\n--- GET STREAM BY ID ---");
    const streamById = await Stream.getStreamById(newStream._id);
    console.log("Stream theo ID:", {
      id: streamById._id,
      title: streamById.title,
      channel: streamById.channel.name,
      streamer: streamById.streamer.displayName,
    });

    // Lấy stream theo channel
    console.log("\n--- GET STREAM BY CHANNEL ---");
    const streamByChannel = await Stream.getStreamByChannel(channel._id);
    console.log("Stream theo channel:", {
      id: streamByChannel._id,
      title: streamByChannel.title,
      isLive: streamByChannel.isLive,
    });

    // Cập nhật thông tin stream
    console.log("\n--- UPDATE STREAM ---");
    const updatedStream = await Stream.updateStream(
      newStream._id,
      {
        title: `Updated Stream ${Date.now()}`,
        description: "Mô tả đã được cập nhật",
        category: "creative",
        tags: ["test", "creative", "updated"],
      },
      streamerId
    );
    console.log("Stream sau khi cập nhật:", {
      id: updatedStream._id,
      title: updatedStream.title,
      description: updatedStream.description,
      category: updatedStream.category,
      tags: updatedStream.tags,
    });

    // Tăng số lượng người xem
    console.log("\n--- INCREASE VIEWERS ---");
    const viewersBeforeIncrease = updatedStream.viewers;
    const streamWithMoreViewers = await Stream.increaseViewers(newStream._id);
    console.log(
      `Số người xem: ${viewersBeforeIncrease} -> ${streamWithMoreViewers.viewers}`
    );
    console.log(`Tổng lượt xem: ${streamWithMoreViewers.totalViews}`);

    // Giảm số lượng người xem
    console.log("\n--- DECREASE VIEWERS ---");
    const streamWithLessViewers = await Stream.decreaseViewers(newStream._id);
    console.log(
      `Số người xem: ${streamWithMoreViewers.viewers} -> ${streamWithLessViewers.viewers}`
    );

    // Kết thúc stream
    console.log("\n--- END STREAM ---");
    const endedStream = await Stream.endStream(newStream._id, streamerId);
    console.log("Stream sau khi kết thúc:", {
      id: endedStream._id,
      title: endedStream.title,
      isLive: endedStream.isLive,
      endedAt: endedStream.endedAt,
    });

    // Xóa stream
    console.log("\n--- DELETE STREAM ---");
    const deleteResult = await Stream.deleteStream(newStream._id, streamerId);
    console.log(deleteResult.message);

    // Kiểm tra xem stream đã bị xóa chưa
    const checkDeleted = await Stream.findById(newStream._id);
    console.log("Stream sau khi xóa:", checkDeleted ? "Vẫn còn" : "Đã xóa");
  } catch (error) {
    console.error("Lỗi trong quá trình test:", error);
  } finally {
    // Đóng kết nối MongoDB
    await mongoose.connection.close();
    console.log("\nĐã đóng kết nối MongoDB");
  }
}

// Chạy hàm test
testStreamCRUD();
