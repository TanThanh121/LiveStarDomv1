const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tên danh mục là bắt buộc"],
      trim: true,
      maxlength: [50, "Tên danh mục không được vượt quá 50 ký tự"],
      unique: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      index: true,
    },
    description: {
      type: String,
      maxlength: [500, "Mô tả danh mục không được vượt quá 500 ký tự"],
      default: "",
    },
    icon: {
      type: String,
      default: "default-category-icon.png",
    },
    color: {
      type: String,
      default: "#6441a5", // Màu mặc định
    },
    parent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    translations: {
      type: Map,
      of: String,
      default: {},
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Tạo virtual field để lấy danh sách danh mục con
categorySchema.virtual("children", {
  ref: "Category",
  localField: "_id",
  foreignField: "parent",
});

// Tạo index để tối ưu truy vấn
categorySchema.index({ name: 1 });
categorySchema.index({ slug: 1 });
categorySchema.index({ parent: 1 });
categorySchema.index({ isActive: 1 });

// Middleware tự động tạo slug từ name trước khi lưu
categorySchema.pre("save", function (next) {
  if (this.isModified("name")) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }
  next();
});

// Phương thức tạo danh mục mới
categorySchema.statics.createCategory = async function (categoryData) {
  try {
    const category = new this(categoryData);
    await category.save();
    return category;
  } catch (error) {
    throw new Error(`Không thể tạo danh mục: ${error.message}`);
  }
};

// Phương thức lấy tất cả danh mục
categorySchema.statics.getAllCategories = async function (filter = {}) {
  try {
    return await this.find({ ...filter, isActive: true }).sort({
      order: 1,
      name: 1,
    });
  } catch (error) {
    throw new Error(`Không thể lấy danh sách danh mục: ${error.message}`);
  }
};

// Phương thức lấy danh mục theo ID
categorySchema.statics.getCategoryById = async function (categoryId) {
  try {
    const category = await this.findById(categoryId);
    if (!category) {
      throw new Error("Danh mục không tồn tại");
    }
    return category;
  } catch (error) {
    throw new Error(`Không thể lấy thông tin danh mục: ${error.message}`);
  }
};

// Phương thức lấy danh mục theo slug
categorySchema.statics.getCategoryBySlug = async function (slug) {
  try {
    const category = await this.findOne({ slug, isActive: true });
    if (!category) {
      throw new Error("Danh mục không tồn tại");
    }
    return category;
  } catch (error) {
    throw new Error(`Không thể lấy thông tin danh mục: ${error.message}`);
  }
};

// Phương thức lấy cấu trúc phân cấp danh mục
categorySchema.statics.getCategoryHierarchy = async function () {
  try {
    // Lấy tất cả danh mục gốc (không có parent)
    const rootCategories = await this.find({ parent: null, isActive: true })
      .sort({ order: 1, name: 1 })
      .populate({
        path: "children",
        match: { isActive: true },
        options: { sort: { order: 1, name: 1 } },
      });

    return rootCategories;
  } catch (error) {
    throw new Error(
      `Không thể lấy cấu trúc phân cấp danh mục: ${error.message}`
    );
  }
};

// Phương thức cập nhật danh mục
categorySchema.statics.updateCategory = async function (
  categoryId,
  updateData
) {
  try {
    const category = await this.findById(categoryId);
    if (!category) {
      throw new Error("Danh mục không tồn tại");
    }

    // Kiểm tra nếu đang cập nhật parent để tránh tạo vòng lặp
    if (
      updateData.parent &&
      updateData.parent.toString() === categoryId.toString()
    ) {
      throw new Error("Không thể đặt danh mục làm danh mục cha của chính nó");
    }

    // Cập nhật thông tin danh mục
    Object.keys(updateData).forEach((key) => {
      category[key] = updateData[key];
    });

    await category.save();
    return category;
  } catch (error) {
    throw new Error(`Không thể cập nhật danh mục: ${error.message}`);
  }
};

// Phương thức xóa danh mục
categorySchema.statics.deleteCategory = async function (categoryId) {
  try {
    // Kiểm tra xem danh mục có danh mục con không
    const childrenCount = await this.countDocuments({ parent: categoryId });
    if (childrenCount > 0) {
      throw new Error(
        "Không thể xóa danh mục có danh mục con. Vui lòng xóa danh mục con trước."
      );
    }

    // Xóa danh mục
    const result = await this.findByIdAndDelete(categoryId);
    if (!result) {
      throw new Error("Danh mục không tồn tại");
    }

    return { message: "Xóa danh mục thành công" };
  } catch (error) {
    throw new Error(`Không thể xóa danh mục: ${error.message}`);
  }
};

// Phương thức vô hiệu hóa danh mục (soft delete)
categorySchema.statics.deactivateCategory = async function (categoryId) {
  try {
    const category = await this.findById(categoryId);
    if (!category) {
      throw new Error("Danh mục không tồn tại");
    }

    category.isActive = false;
    await category.save();
    return { message: "Vô hiệu hóa danh mục thành công" };
  } catch (error) {
    throw new Error(`Không thể vô hiệu hóa danh mục: ${error.message}`);
  }
};

// Phương thức thêm bản dịch cho danh mục
categorySchema.statics.addTranslation = async function (
  categoryId,
  locale,
  translation
) {
  try {
    const category = await this.findById(categoryId);
    if (!category) {
      throw new Error("Danh mục không tồn tại");
    }

    // Thêm hoặc cập nhật bản dịch
    category.translations.set(locale, translation);
    await category.save();
    return category;
  } catch (error) {
    throw new Error(`Không thể thêm bản dịch: ${error.message}`);
  }
};

const Category = mongoose.model("Category", categorySchema);

module.exports = Category;
