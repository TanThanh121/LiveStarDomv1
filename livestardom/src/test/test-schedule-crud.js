const mongoose = require("mongoose");
require("dotenv").config();

// Import các model cần thiết
const Schedule = require("../models/Schedule");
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
async function testScheduleCRUD() {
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
        description: "Channel cho test schedule",
        category: "gaming",
        tags: ["test", "gaming"],
        customURL: `test_${Date.now().toString().slice(-8)}`,
      });
    }
    console.log("Channel ID:", channel._id);

    // Tạo lịch stream mới
    console.log("\n--- CREATE SCHEDULE ---");
    // Tạo thời gian bắt đầu là 1 ngày sau hiện tại
    const startTime = new Date();
    startTime.setDate(startTime.getDate() + 1);
    startTime.setHours(20, 0, 0, 0); // 8:00 PM

    const scheduleData = {
      channel: channel._id,
      streamer: streamerId,
      title: `Test Schedule ${Date.now()}`,
      description: "Lịch stream để test các chức năng CRUD",
      scheduledStartTime: startTime,
      estimatedDuration: 120, // 2 giờ
      category: "gaming",
      tags: ["test", "gameplay"],
      isRecurring: false,
    };

    const newSchedule = await Schedule.createSchedule(scheduleData);
    console.log("Lịch stream mới được tạo:", {
      id: newSchedule._id,
      title: newSchedule.title,
      scheduledStartTime: newSchedule.scheduledStartTime,
      status: newSchedule.status,
    });

    // Tạo lịch stream định kỳ
    console.log("\n--- CREATE RECURRING SCHEDULE ---");
    // Tạo thời gian bắt đầu là 2 ngày sau hiện tại
    const recurringStartTime = new Date();
    recurringStartTime.setDate(recurringStartTime.getDate() + 2);
    recurringStartTime.setHours(19, 0, 0, 0); // 7:00 PM

    // Tạo ngày kết thúc là 1 tháng sau
    const endDate = new Date();
    endDate.setMonth(endDate.getMonth() + 1);

    const recurringScheduleData = {
      channel: channel._id,
      streamer: streamerId,
      title: `Test Recurring Schedule ${Date.now()}`,
      description: "Lịch stream định kỳ để test",
      scheduledStartTime: recurringStartTime,
      estimatedDuration: 90, // 1.5 giờ
      category: "creative",
      tags: ["test", "recurring"],
      isRecurring: true,
      recurringPattern: {
        frequency: "weekly",
        daysOfWeek: [1, 3, 5], // Thứ 2, 4, 6
        endDate: endDate,
      },
    };

    const newRecurringSchedule = await Schedule.createSchedule(
      recurringScheduleData
    );
    console.log("Lịch stream định kỳ mới được tạo:", {
      id: newRecurringSchedule._id,
      title: newRecurringSchedule.title,
      isRecurring: newRecurringSchedule.isRecurring,
      frequency: newRecurringSchedule.recurringPattern.frequency,
      daysOfWeek: newRecurringSchedule.recurringPattern.daysOfWeek,
    });

    // Lấy danh sách lịch stream sắp tới
    console.log("\n--- GET UPCOMING SCHEDULES ---");
    const upcomingSchedules = await Schedule.getUpcomingSchedules({ limit: 5 });
    console.log(
      `Tìm thấy ${upcomingSchedules.schedules.length} lịch stream sắp tới`
    );
    console.log("Thông tin phân trang:", upcomingSchedules.pagination);

    // Lấy lịch stream theo channel
    console.log("\n--- GET SCHEDULES BY CHANNEL ---");
    const channelSchedules = await Schedule.getSchedulesByChannel(channel._id, {
      limit: 5,
    });
    console.log(
      `Tìm thấy ${channelSchedules.schedules.length} lịch stream của channel`
    );
    console.log("Thông tin phân trang:", channelSchedules.pagination);

    // Lấy lịch stream theo streamer
    console.log("\n--- GET SCHEDULES BY STREAMER ---");
    const streamerSchedules = await Schedule.getSchedulesByStreamer(
      streamerId,
      { limit: 5 }
    );
    console.log(
      `Tìm thấy ${streamerSchedules.schedules.length} lịch stream của streamer`
    );
    console.log("Thông tin phân trang:", streamerSchedules.pagination);

    // Lấy chi tiết lịch stream
    console.log("\n--- GET SCHEDULE BY ID ---");
    const scheduleById = await Schedule.getScheduleById(newSchedule._id);
    console.log("Lịch stream theo ID:", {
      id: scheduleById._id,
      title: scheduleById.title,
      channel: scheduleById.channel.name,
      streamer: scheduleById.streamer.displayName,
    });

    // Cập nhật thông tin lịch stream
    console.log("\n--- UPDATE SCHEDULE ---");
    const updatedSchedule = await Schedule.updateSchedule(
      newSchedule._id,
      {
        title: `Updated Schedule ${Date.now()}`,
        description: "Mô tả đã được cập nhật",
        category: "creative",
        tags: ["test", "creative", "updated"],
      },
      streamerId
    );
    console.log("Lịch stream sau khi cập nhật:", {
      id: updatedSchedule._id,
      title: updatedSchedule.title,
      description: updatedSchedule.description,
      category: updatedSchedule.category,
      tags: updatedSchedule.tags,
    });

    // Bắt đầu stream theo lịch
    console.log("\n--- START SCHEDULED STREAM ---");
    try {
      const streamData = {
        title: `Live Stream từ lịch ${Date.now()}`,
        description: "Stream được bắt đầu từ lịch đã đặt",
        streamPath: `/live/${streamerId}`,
        streamKey: `sk_${Date.now()}`,
      };

      const startResult = await Schedule.startScheduledStream(
        newSchedule._id,
        streamData,
        streamerId
      );

      console.log("Kết quả bắt đầu stream:", {
        scheduleId: startResult.schedule._id,
        scheduleStatus: startResult.schedule.status,
        streamId: startResult.stream._id,
        streamTitle: startResult.stream.title,
        isLive: startResult.stream.isLive,
      });

      // Kết thúc stream
      console.log("\n--- END STREAM ---");
      const endedStream = await Stream.endStream(
        startResult.stream._id,
        streamerId
      );
      console.log("Stream sau khi kết thúc:", {
        id: endedStream._id,
        title: endedStream.title,
        isLive: endedStream.isLive,
        endedAt: endedStream.endedAt,
      });

      // Kiểm tra trạng thái lịch stream sau khi kết thúc stream
      console.log("\n--- CHECK SCHEDULE STATUS AFTER STREAM ENDED ---");
      const completedSchedule = await Schedule.completeSchedule(
        startResult.stream._id
      );
      if (completedSchedule) {
        console.log("Lịch stream sau khi stream kết thúc:", {
          id: completedSchedule._id,
          title: completedSchedule.title,
          status: completedSchedule.status,
        });
      } else {
        console.log(
          "Không tìm thấy lịch stream tương ứng với stream đã kết thúc"
        );
      }
    } catch (error) {
      console.error("Lỗi khi bắt đầu stream theo lịch:", error.message);
    }

    // Hủy lịch stream định kỳ
    console.log("\n--- CANCEL SCHEDULE ---");
    const cancelledSchedule = await Schedule.cancelSchedule(
      newRecurringSchedule._id,
      streamerId
    );
    console.log("Lịch stream sau khi hủy:", {
      id: cancelledSchedule._id,
      title: cancelledSchedule.title,
      status: cancelledSchedule.status,
    });

    // Xóa lịch stream
    console.log("\n--- DELETE SCHEDULE ---");
    const deleteResult = await Schedule.deleteSchedule(
      cancelledSchedule._id,
      streamerId
    );
    console.log(deleteResult.message);

    // Kiểm tra xem lịch stream đã bị xóa chưa
    try {
      const checkDeleted = await Schedule.findById(cancelledSchedule._id);
      console.log(
        "Lịch stream sau khi xóa:",
        checkDeleted ? "Vẫn còn" : "Đã xóa"
      );
    } catch (error) {
      console.log("Lịch stream đã được xóa thành công");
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
testScheduleCRUD();
