const mongoose = require("mongoose");
require("dotenv").config();

// Import model User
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
async function testUserCRUD() {
  await connectDB();

  try {
    // Tạo user mới
    console.log("\n--- CREATE USER ---");

    // Tạo instance của model nhưng chưa lưu
    const userInstance = new User({
      username: `testuser_${Date.now()}`,
      email: `test_${Date.now()}@example.com`,
      password: "password123",
      displayName: "Test User",
    });

    // Kiểm tra validation
    try {
      await userInstance.validate();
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
    const newUser = await User.createUser({
      username: `test_${timestamp.toString().slice(-8)}`, // Rút ngắn timestamp hơn nữa
      email: `test${timestamp}@example.com`,
      password: "password123",
      displayName: "Test User",
    });
    console.log("User đã được tạo thành công:", newUser);

    // Lấy tất cả users
    console.log("\n--- GET ALL USERS ---");
    const allUsers = await User.getAllUsers();
    console.log(`Tìm thấy ${allUsers.length} users`);

    // Lấy user theo ID
    console.log("\n--- GET USER BY ID ---");
    const user = await User.getUserById(newUser._id);
    console.log("User được tìm thấy:", user);

    // Cập nhật user
    console.log("\n--- UPDATE USER ---");
    const updatedUser = await User.updateUser(newUser._id, {
      displayName: "Updated Test User",
      bio: "This is a test user for CRUD operations",
    });
    console.log("User đã được cập nhật:", updatedUser);

    // Xóa mềm user
    console.log("\n--- SOFT DELETE USER ---");
    const deactivatedUser = await User.softDeleteUser(newUser._id);
    console.log("User đã bị vô hiệu hóa:", deactivatedUser);

    // Xóa user
    console.log("\n--- DELETE USER ---");
    const deletedUser = await User.deleteUser(newUser._id);
    console.log("User đã được xóa:", deletedUser);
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
testUserCRUD();
