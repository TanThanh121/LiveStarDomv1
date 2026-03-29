const mongoose = require("mongoose");
require("dotenv").config();

// Import các model cần thiết
const Chat = require("../models/Chat");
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
async function testChatCRUD() {
  await connectDB();

  try {
    // Tìm hoặc tạo user để gửi tin nhắn
    console.log("\n--- TÌM USER ĐỂ GỬI TIN NHẮN ---");
    const users = await User.find().limit(2);
    if (users.length < 2) {
      console.log("Không đủ user. Tạo user mới...");

      // Tạo user mới nếu không tìm thấy đủ
      const timestamp = Date.now();
      if (users.length === 0) {
        await User.createUser({
          username: `streamer_${timestamp.toString().slice(-8)}`,
          email: `streamer${timestamp}@example.com`,
          password: "password123",
          displayName: "Test Streamer",
          isStreamer: true,
          streamKey: `sk_${timestamp}`,
        });
        await User.createUser({
          username: `viewer_${timestamp.toString().slice(-8)}`,
          email: `viewer${timestamp}@example.com`,
          password: "password123",
          displayName: "Test Viewer",
        });
      } else if (users.length === 1) {
        await User.createUser({
          username: `viewer_${timestamp.toString().slice(-8)}`,
          email: `viewer${timestamp}@example.com`,
          password: "password123",
          displayName: "Test Viewer",
        });
      }
      // Lấy lại danh sách user sau khi tạo
      var userList = await User.find().limit(2);
    } else {
      var userList = users;
    }

    const streamerId = userList[0]._id;
    const viewerId = userList[1]._id;
    console.log("Streamer ID:", streamerId);
    console.log("Viewer ID:", viewerId);

    // Cập nhật user thành streamer nếu chưa phải
    await User.findByIdAndUpdate(streamerId, {
      isStreamer: true,
      streamKey: `sk_${Date.now()}`,
    });

    // Tìm hoặc tạo channel cho streamer
    console.log("\n--- TÌM HOẶC TẠO CHANNEL ---");
    let channel = await Channel.findOne({ owner: streamerId });

    if (!channel) {
      console.log("Không tìm thấy channel. Tạo channel mới...");
      channel = await Channel.createChannel({
        owner: streamerId,
        name: `Test Channel ${Date.now()}`,
        description: "Channel cho test chat",
        category: "gaming",
        tags: ["test", "gaming"],
        customURL: `test_${Date.now().toString().slice(-8)}`,
      });
    }
    console.log("Channel ID:", channel._id);

    // Tìm hoặc tạo stream cho channel
    console.log("\n--- TÌM HOẶC TẠO STREAM ---");
    let stream = await Stream.findOne({
      channel: channel._id,
      isLive: true,
    });

    if (!stream) {
      console.log("Không tìm thấy stream đang live. Tạo stream mới...");
      stream = await Stream.createStream({
        title: `Test Stream ${Date.now()}`,
        description: "Stream để test chat",
        channel: channel._id,
        streamer: streamerId,
        category: "gaming",
        tags: ["test", "chat"],
        streamPath: `/live/${streamerId}`,
        streamKey: `sk_${Date.now()}`,
      });
    }
    console.log("Stream ID:", stream._id);

    // Tạo tin nhắn mới
    console.log("\n--- CREATE MESSAGE ---");
    const messageData = {
      stream: stream._id,
      user: viewerId,
      message: `Test message ${Date.now()}`,
      type: "text",
    };

    const newMessage = await Chat.createMessage(messageData);
    console.log("Tin nhắn mới được tạo:", {
      id: newMessage._id,
      message: newMessage.message,
      type: newMessage.type,
      createdAt: newMessage.createdAt,
    });

    // Tạo tin nhắn đặc biệt (donation)
    console.log("\n--- CREATE SPECIAL MESSAGE ---");
    const donationData = {
      stream: stream._id,
      user: viewerId,
      message: "Cảm ơn streamer!",
      type: "donation",
      metadata: {
        amount: 100,
        color: "#FF5733",
      },
    };

    const donationMessage = await Chat.createMessage(donationData);
    console.log("Tin nhắn donation được tạo:", {
      id: donationMessage._id,
      message: donationMessage.message,
      type: donationMessage.type,
      amount: donationMessage.metadata.amount,
    });

    // Lấy tin nhắn của stream
    console.log("\n--- GET MESSAGES BY STREAM ---");
    const messages = await Chat.getMessagesByStream(stream._id, { limit: 10 });
    console.log(`Tìm thấy ${messages.messages.length} tin nhắn trong stream`);
    console.log("Thông tin phân trang:", messages.pagination);

    // Lấy tin nhắn của user trong stream
    console.log("\n--- GET MESSAGES BY USER ---");
    const userMessages = await Chat.getMessagesByUser(stream._id, viewerId, {
      limit: 10,
    });
    console.log(
      `Tìm thấy ${userMessages.messages.length} tin nhắn của user trong stream`
    );
    console.log("Thông tin phân trang:", userMessages.pagination);

    // Highlight tin nhắn
    console.log("\n--- HIGHLIGHT MESSAGE ---");
    const highlightedMessage = await Chat.highlightMessage(
      newMessage._id,
      streamerId
    );
    console.log("Tin nhắn sau khi highlight:", {
      id: highlightedMessage._id,
      message: highlightedMessage.message,
      isHighlighted: highlightedMessage.isHighlighted,
    });

    // Xóa tin nhắn (soft delete)
    console.log("\n--- DELETE MESSAGE ---");
    const deleteResult = await Chat.deleteMessage(newMessage._id, streamerId);
    console.log(deleteResult.message);

    // Kiểm tra tin nhắn sau khi xóa
    const messagesAfterDelete = await Chat.getMessagesByStream(stream._id, {
      limit: 10,
    });
    console.log(
      `Còn lại ${messagesAfterDelete.messages.length} tin nhắn hiển thị trong stream`
    );

    // Xóa tất cả tin nhắn của user trong stream
    console.log("\n--- DELETE ALL MESSAGES BY USER ---");
    const deleteAllResult = await Chat.deleteAllMessagesByUser(
      stream._id,
      viewerId,
      streamerId
    );
    console.log(deleteAllResult.message);

    // Kiểm tra sau khi xóa tất cả tin nhắn của user
    const messagesAfterDeleteAll = await Chat.getMessagesByUser(
      stream._id,
      viewerId,
      { limit: 10 }
    );
    console.log(
      `Còn lại ${messagesAfterDeleteAll.messages.length} tin nhắn hiển thị của user`
    );

    // Kết thúc stream
    console.log("\n--- END STREAM ---");
    const endedStream = await Stream.endStream(stream._id, streamerId);
    console.log("Stream sau khi kết thúc:", {
      id: endedStream._id,
      title: endedStream.title,
      isLive: endedStream.isLive,
    });

    // Thử tạo tin nhắn sau khi stream kết thúc (sẽ báo lỗi)
    console.log("\n--- TRY CREATE MESSAGE AFTER STREAM ENDED ---");
    try {
      await Chat.createMessage({
        stream: stream._id,
        user: viewerId,
        message: "Tin nhắn sau khi stream kết thúc",
        type: "text",
      });
    } catch (error) {
      console.log(
        "Lỗi khi gửi tin nhắn sau khi stream kết thúc:",
        error.message
      );
    }
  } catch (error) {
    console.error("Lỗi trong quá trình test:", error);
  } finally {
    // Đóng kết nối MongoDB
    await mongoose.connection.close();
    console.log("\nĐã đóng kết nối MongoDB");
  }
}

// Chạy hàm test
testChatCRUD();
