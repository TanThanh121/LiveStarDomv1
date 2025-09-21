const mongoose = require("mongoose");
require("dotenv").config();

// Import các model cần thiết
const Category = require("../models/Category");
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
async function testCategoryCRUD() {
  await connectDB();

  try {
    // Tìm một user để làm admin (người quản lý danh mục)
    console.log("\n--- TÌM USER CHO ADMIN ---");
    const users = await User.find().limit(1);
    if (users.length === 0) {
      console.log("Không tìm thấy user nào. Tạo user mới...");

      // Tạo user mới nếu không tìm thấy
      const timestamp = Date.now();
      const newUser = await User.createUser({
        username: `admin_${timestamp.toString().slice(-8)}`,
        email: `admin${timestamp}@example.com`,
        password: "password123",
        displayName: "Test Admin",
        role: "admin",
      });
      var adminId = newUser._id;
    } else {
      var adminId = users[0]._id;
      // Cập nhật user thành admin nếu chưa phải
      await User.findByIdAndUpdate(adminId, {
        role: "admin",
      });
    }
    console.log("Admin ID:", adminId);

    // Tạo danh mục gốc (root category)
    console.log("\n--- CREATE ROOT CATEGORY ---");
    const rootCategoryData = {
      name: `Gaming ${Date.now().toString().slice(-8)}`,
      description: "Danh mục cho các game và nội dung liên quan đến game",
      icon: "gaming-icon.png",
      color: "#6441a5",
    };

    const rootCategory = await Category.createCategory(rootCategoryData);
    console.log("Danh mục gốc được tạo:", {
      id: rootCategory._id,
      name: rootCategory.name,
      slug: rootCategory.slug,
    });

    // Tạo danh mục con (sub-category)
    console.log("\n--- CREATE SUB-CATEGORY ---");
    const subCategoryData = {
      name: `FPS Games ${Date.now().toString().slice(-8)}`,
      description: "Danh mục cho các game bắn súng góc nhìn thứ nhất",
      icon: "fps-icon.png",
      color: "#e91916",
      parent: rootCategory._id,
    };

    const subCategory = await Category.createCategory(subCategoryData);
    console.log("Danh mục con được tạo:", {
      id: subCategory._id,
      name: subCategory.name,
      slug: subCategory.slug,
      parent: subCategory.parent,
    });

    // Tạo danh mục con cấp 2 (sub-sub-category)
    console.log("\n--- CREATE SUB-SUB-CATEGORY ---");
    const subSubCategoryData = {
      name: `Valorant ${Date.now().toString().slice(-8)}`,
      description: "Danh mục dành riêng cho game Valorant",
      icon: "valorant-icon.png",
      color: "#fa4454",
      parent: subCategory._id,
    };

    const subSubCategory = await Category.createCategory(subSubCategoryData);
    console.log("Danh mục con cấp 2 được tạo:", {
      id: subSubCategory._id,
      name: subSubCategory.name,
      slug: subSubCategory.slug,
      parent: subSubCategory.parent,
    });

    // Lấy tất cả danh mục
    console.log("\n--- GET ALL CATEGORIES ---");
    const allCategories = await Category.getAllCategories();
    console.log(`Tìm thấy ${allCategories.length} danh mục`);

    // Lấy danh mục theo ID
    console.log("\n--- GET CATEGORY BY ID ---");
    const categoryById = await Category.getCategoryById(rootCategory._id);
    console.log("Danh mục theo ID:", {
      id: categoryById._id,
      name: categoryById.name,
      slug: categoryById.slug,
    });

    // Lấy danh mục theo slug
    console.log("\n--- GET CATEGORY BY SLUG ---");
    const categoryBySlug = await Category.getCategoryBySlug(rootCategory.slug);
    console.log("Danh mục theo slug:", {
      id: categoryBySlug._id,
      name: categoryBySlug.name,
      slug: categoryBySlug.slug,
    });

    // Lấy cấu trúc phân cấp danh mục
    console.log("\n--- GET CATEGORY HIERARCHY ---");
    const categoryHierarchy = await Category.getCategoryHierarchy();
    console.log(`Tìm thấy ${categoryHierarchy.length} danh mục gốc`);
    console.log("Cấu trúc phân cấp danh mục:", {
      rootName: categoryHierarchy[0].name,
      childrenCount: categoryHierarchy[0].children
        ? categoryHierarchy[0].children.length
        : 0,
    });

    // Cập nhật thông tin danh mục
    console.log("\n--- UPDATE CATEGORY ---");
    const updatedCategory = await Category.updateCategory(rootCategory._id, {
      name: `Updated Gaming ${Date.now().toString().slice(-8)}`,
      description: "Mô tả đã được cập nhật",
      color: "#9146ff",
      order: 1,
    });
    console.log("Danh mục sau khi cập nhật:", {
      id: updatedCategory._id,
      name: updatedCategory.name,
      slug: updatedCategory.slug,
      description: updatedCategory.description,
      color: updatedCategory.color,
      order: updatedCategory.order,
    });

    // Thêm bản dịch cho danh mục
    console.log("\n--- ADD TRANSLATION ---");
    const categoryWithTranslation = await Category.addTranslation(
      rootCategory._id,
      "vi",
      "Trò chơi"
    );
    console.log("Danh mục sau khi thêm bản dịch:", {
      id: categoryWithTranslation._id,
      name: categoryWithTranslation.name,
      translations: Object.fromEntries(categoryWithTranslation.translations),
    });

    // Vô hiệu hóa danh mục (soft delete)
    console.log("\n--- DEACTIVATE CATEGORY ---");
    const deactivateResult = await Category.deactivateCategory(
      subSubCategory._id
    );
    console.log(deactivateResult.message);

    // Xóa danh mục con cấp 2
    console.log("\n--- DELETE SUB-SUB-CATEGORY ---");
    const deleteSubSubResult = await Category.deleteCategory(
      subSubCategory._id
    );
    console.log(deleteSubSubResult.message);

    // Thử xóa danh mục có danh mục con (sẽ báo lỗi)
    console.log("\n--- TRY DELETE CATEGORY WITH CHILDREN ---");
    try {
      await Category.deleteCategory(rootCategory._id);
    } catch (error) {
      console.log("Lỗi khi xóa danh mục có danh mục con:", error.message);
    }

    // Xóa danh mục con
    console.log("\n--- DELETE SUB-CATEGORY ---");
    const deleteSubResult = await Category.deleteCategory(subCategory._id);
    console.log(deleteSubResult.message);

    // Xóa danh mục gốc
    console.log("\n--- DELETE ROOT CATEGORY ---");
    const deleteRootResult = await Category.deleteCategory(rootCategory._id);
    console.log(deleteRootResult.message);

    // Kiểm tra xem danh mục đã bị xóa chưa
    try {
      const checkDeleted = await Category.getCategoryById(rootCategory._id);
      console.log("Danh mục sau khi xóa:", checkDeleted ? "Vẫn còn" : "Đã xóa");
    } catch (error) {
      console.log("Danh mục đã được xóa thành công:", error.message);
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
testCategoryCRUD();
