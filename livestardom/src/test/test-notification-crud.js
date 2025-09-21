const mongoose = require("mongoose");
const dotenv = require("dotenv");

// Load các model
const Notification = require("../models/Notification");
const User = require("../models/User");

// Cấu hình môi trường
dotenv.config();

// Kết nối đến MongoDB
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      // Loại bỏ các tùy chọn không được hỗ trợ
      // useCreateIndex: true,
      // useFindAndModify: false,
    });
    console.log("Kết nối MongoDB thành công");
  } catch (error) {
    console.error("Lỗi kết nối MongoDB:", error.message);
    process.exit(1);
  }
};

/**
 * Hàm kiểm tra các chức năng CRUD của model Notification
 */
const testNotificationCRUD = async () => {
  try {
    console.log("===== BẮT ĐẦU KIỂM TRA NOTIFICATION CRUD =====");

    // Tìm hoặc tạo người dùng để test
    let sender = await User.findOne({ username: "testuser1" });
    if (!sender) {
      sender = await User.create({
        username: "testuser1",
        email: "testuser1@example.com",
        password: "password123",
        displayName: "Test User 1",
      });
      console.log("Đã tạo người dùng gửi:", sender.username);
    } else {
      console.log("Đã tìm thấy người dùng gửi:", sender.username);
    }

    let recipient = await User.findOne({ username: "testuser2" });
    if (!recipient) {
      recipient = await User.create({
        username: "testuser2",
        email: "testuser2@example.com",
        password: "password123",
        displayName: "Test User 2",
      });
      console.log("Đã tạo người dùng nhận:", recipient.username);
    } else {
      console.log("Đã tìm thấy người dùng nhận:", recipient.username);
    }

    // 1. Tạo thông báo mới
    console.log("\n1. Tạo thông báo mới");
    const newNotification = await Notification.createNotification({
      recipient: recipient._id,
      sender: sender._id,
      type: "new_follower",
      title: "Người theo dõi mới",
      content: `${sender.displayName} đã bắt đầu theo dõi bạn!`,
      relatedResource: {
        resourceType: "user",
        resourceId: sender._id,
      },
    });
    console.log("Đã tạo thông báo:", newNotification);

    // 2. Tạo nhiều thông báo khác nhau để test
    console.log("\n2. Tạo nhiều thông báo khác nhau");
    const notificationTypes = [
      {
        type: "stream_started",
        title: "Stream đã bắt đầu",
        content: `${sender.displayName} đã bắt đầu phát trực tiếp!`,
      },
      {
        type: "subscription",
        title: "Người đăng ký mới",
        content: `${sender.displayName} đã đăng ký kênh của bạn!`,
      },
      {
        type: "donation",
        title: "Donation mới",
        content: `${sender.displayName} đã donate 100 coins cho bạn!`,
      },
      {
        type: "system",
        title: "Cập nhật hệ thống",
        content: "Hệ thống sẽ bảo trì vào ngày mai từ 2-4 giờ sáng.",
      },
    ];

    for (const notifData of notificationTypes) {
      await Notification.createNotification({
        recipient: recipient._id,
        sender: notifData.type === "system" ? null : sender._id,
        type: notifData.type,
        title: notifData.title,
        content: notifData.content,
        relatedResource:
          notifData.type === "system"
            ? { resourceType: "system" }
            : { resourceType: "user", resourceId: sender._id },
      });
    }
    console.log("Đã tạo thêm 4 thông báo khác nhau");

    // 3. Lấy danh sách thông báo của người dùng
    console.log("\n3. Lấy danh sách thông báo của người dùng");
    const userNotifications = await Notification.getNotificationsForUser(
      recipient._id
    );
    console.log(`Tìm thấy ${userNotifications.notifications.length} thông báo`);
    console.log("Thông tin phân trang:", userNotifications.pagination);

    // 4. Lấy danh sách thông báo theo loại
    console.log("\n4. Lấy danh sách thông báo theo loại");
    const systemNotifications = await Notification.getNotificationsForUser(
      recipient._id,
      {
        type: "system",
      }
    );
    console.log(
      `Tìm thấy ${systemNotifications.notifications.length} thông báo hệ thống`
    );

    // 5. Đánh dấu một thông báo đã đọc
    console.log("\n5. Đánh dấu một thông báo đã đọc");
    const firstNotification = userNotifications.notifications[0];
    const updatedNotification = await Notification.markAsRead(
      firstNotification._id
    );
    console.log("Thông báo sau khi đánh dấu đã đọc:", updatedNotification);

    // 6. Kiểm tra số lượng thông báo chưa đọc
    console.log("\n6. Kiểm tra số lượng thông báo chưa đọc");
    const unreadNotifications = await Notification.getNotificationsForUser(
      recipient._id,
      {
        unreadOnly: true,
      }
    );
    console.log(
      `Số thông báo chưa đọc: ${unreadNotifications.pagination.unreadCount}`
    );

    // 7. Đánh dấu tất cả thông báo đã đọc
    console.log("\n7. Đánh dấu tất cả thông báo đã đọc");
    const markAllResult = await Notification.markAllAsRead(recipient._id);
    console.log("Kết quả đánh dấu tất cả đã đọc:", markAllResult);

    // 8. Kiểm tra lại số lượng thông báo chưa đọc
    console.log("\n8. Kiểm tra lại số lượng thông báo chưa đọc");
    const afterMarkAllUnread = await Notification.getNotificationsForUser(
      recipient._id,
      {
        unreadOnly: true,
      }
    );
    console.log(
      `Số thông báo chưa đọc sau khi đánh dấu tất cả: ${afterMarkAllUnread.pagination.unreadCount}`
    );

    // 9. Tạo thông báo hàng loạt
    console.log("\n9. Tạo thông báo hàng loạt");
    // Tìm thêm một số người dùng để test
    let testUsers = [];
    for (let i = 3; i <= 5; i++) {
      let user = await User.findOne({ username: `testuser${i}` });
      if (!user) {
        user = await User.create({
          username: `testuser${i}`,
          email: `testuser${i}@example.com`,
          password: "password123",
          displayName: `Test User ${i}`,
        });
        console.log(`Đã tạo người dùng: ${user.username}`);
      }
      testUsers.push(user._id);
    }

    // Tạo thông báo hàng loạt cho nhiều người dùng
    const bulkResult = await Notification.createBulkNotifications(
      [recipient._id, ...testUsers],
      {
        sender: sender._id,
        type: "system",
        title: "Thông báo hàng loạt",
        content: "Đây là thông báo gửi đến nhiều người dùng cùng lúc",
        relatedResource: { resourceType: "system" },
      }
    );
    console.log(`Đã tạo ${bulkResult.count} thông báo hàng loạt`);

    // 10. Xóa một thông báo
    console.log("\n10. Xóa một thông báo");
    const deleteResult = await Notification.deleteNotification(
      firstNotification._id,
      recipient._id
    );
    console.log("Kết quả xóa thông báo:", deleteResult);

    // 11. Xóa tất cả thông báo hệ thống
    console.log("\n11. Xóa tất cả thông báo hệ thống");
    const deleteSystemResult = await Notification.deleteAllNotifications(
      recipient._id,
      {
        type: "system",
      }
    );
    console.log("Kết quả xóa thông báo hệ thống:", deleteSystemResult);

    // 12. Kiểm tra lại danh sách thông báo sau khi xóa
    console.log("\n12. Kiểm tra lại danh sách thông báo sau khi xóa");
    const finalNotifications = await Notification.getNotificationsForUser(
      recipient._id
    );
    console.log(
      `Số thông báo còn lại: ${finalNotifications.notifications.length}`
    );

    console.log("\n===== KẾT THÚC KIỂM TRA NOTIFICATION CRUD =====");
  } catch (error) {
    console.error("Lỗi trong quá trình test:", error);
  } finally {
    // Đóng kết nối MongoDB
    mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
};

// Chạy test
connectDB().then(() => {
  testNotificationCRUD();
});
