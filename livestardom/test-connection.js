const mongoose = require("mongoose");
require("dotenv").config();

// Lấy URI từ biến môi trường
const uri = process.env.MONGODB_URI;

async function testConnection() {
  try {
    // Kết nối đến MongoDB
    await mongoose.connect(uri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("Kết nối MongoDB thành công!");

    // Lấy danh sách collections
    const collections = await mongoose.connection.db
      .listCollections()
      .toArray();

    if (collections.length === 0) {
      console.log("Database chưa có collections nào.");
    } else {
      console.log("Danh sách collections trong database:");
      collections.forEach((collection) => {
        console.log(`- ${collection.name}`);
      });
    }

    // Kiểm tra thông tin database
    const dbStats = await mongoose.connection.db.stats();
    console.log("\nThông tin database:");
    console.log(`- Database name: ${mongoose.connection.db.databaseName}`);
    console.log(`- Số lượng collections: ${dbStats.collections}`);
    console.log(`- Số lượng documents: ${dbStats.objects}`);
    console.log(
      `- Kích thước database: ${(dbStats.dataSize / 1024 / 1024).toFixed(2)} MB`
    );
  } catch (error) {
    console.error("Lỗi kết nối MongoDB:", error.message);
  } finally {
    // Đóng kết nối
    await mongoose.connection.close();
    console.log("Đã đóng kết nối MongoDB");
  }
}

// Chạy hàm test
testConnection();
