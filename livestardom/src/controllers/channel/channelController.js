const Channel = require("../../models/Channel");
const { getChannelCounts } = require("../../realtime/viewers");
const { uploadBanner } = require("../../middleware/upload");

// Helper: chuẩn hóa customURL
function normalizeCustomURL(value) {
  return (value || "").toLowerCase();
}

// GET /api/channels
async function listChannels(req, res) {
  try {
    const { category, q, page = 1, limit = 20 } = req.query;

    const filter = { isActive: true };
    if (category) filter.category = category;
    if (q) filter.name = { $regex: q, $options: "i" };

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.max(parseInt(limit, 10) || 20, 1);
    const skip = (pageNum - 1) * limitNum;

    const channels = await Channel.find(filter)
      .sort({ followers: -1, totalViews: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const total = await Channel.countDocuments(filter);

    res.json({
      success: true,
      data: channels,
      pagination: {
        total,
        page: pageNum,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

// GET /api/channels/:id
async function getChannelById(req, res) {
  try {
    const channel = await Channel.findById(req.params.id);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    res.json({ success: true, data: channel });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

// GET /api/channels/@:customURL
async function getChannelByCustomURL(req, res) {
  try {
    const customURL = normalizeCustomURL(req.params.customURL);
    const channel = await Channel.findOne({ customURL });
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    res.json({ success: true, data: channel });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

// POST /api/channels
async function createChannel(req, res) {
  try {
    const { name, description, banner, category, tags, customURL } = req.body;
    const owner = req.userId;

    if (!name || !name.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Tên kênh là bắt buộc" });
    }

    // Kiểm tra customURL tồn tại
    const normalizedCustomURL = customURL
      ? normalizeCustomURL(customURL)
      : undefined;
    if (normalizedCustomURL) {
      const exists = await Channel.findOne({ customURL: normalizedCustomURL });
      if (exists)
        return res
          .status(400)
          .json({ success: false, message: "customURL đã tồn tại" });
    }

    const existing = await Channel.findOne({ owner });
    if (existing) {
      return res
        .status(400)
        .json({ success: false, message: "Người dùng này đã có kênh" });
    }

    const channel = await Channel.create({
      owner,
      name: name.trim(),
      description,
      banner,
      category,
      tags,
      customURL: normalizedCustomURL,
    });

    res.status(201).json({ success: true, data: channel });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

// PUT /api/channels/:id
async function updateChannel(req, res) {
  try {
    const { id } = req.params;
    const channel = await Channel.findById(id);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });

    // Chỉ chủ kênh mới được cập nhật
    if (channel.owner.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Không có quyền cập nhật kênh" });
    }

    const allowed = [
      "name",
      "description",
      "banner",
      "category",
      "tags",
      "customURL",
      "isActive",
    ];
    for (const key of allowed) {
      if (Object.prototype.hasOwnProperty.call(req.body, key)) {
        channel[key] = req.body[key];
      }
    }

    // Nếu đổi customURL, kiểm tra trùng và chuẩn hóa
    if (
      Object.prototype.hasOwnProperty.call(req.body, "customURL") &&
      req.body.customURL
    ) {
      const normalizedCustomURL = normalizeCustomURL(req.body.customURL);
      const exists = await Channel.findOne({
        customURL: normalizedCustomURL,
        _id: { $ne: id },
      });
      if (exists)
        return res
          .status(400)
          .json({ success: false, message: "customURL đã tồn tại" });
      channel.customURL = normalizedCustomURL;
    }

    // Chuẩn hóa name
    if (channel.name) channel.name = channel.name.trim();

    await channel.save();
    res.json({ success: true, data: channel });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

// DELETE /api/channels/:id (soft deactivate)
async function deleteChannel(req, res) {
  try {
    const { id } = req.params;
    const channel = await Channel.findById(id);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });

    // Chỉ chủ kênh mới được xóa/vô hiệu hóa
    if (channel.owner.toString() !== req.userId.toString()) {
      return res
        .status(403)
        .json({ success: false, message: "Không có quyền xóa kênh" });
    }

    channel.isActive = false;
    await channel.save();

    res.json({ success: true, message: "Đã vô hiệu hóa channel" });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}

async function getMyChannel(req, res) {
  try {
    const channel = await Channel.findOne({ owner: req.userId });
    if (!channel) {
      return res
        .status(404)
        .json({ success: false, message: "Bạn chưa có kênh" });
    }
    res.json({ success: true, data: channel });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Lỗi server", error: error.message });
  }
}
module.exports = {
  listChannels,
  getChannelById,
  getChannelByCustomURL,
  createChannel,
  updateChannel,
  deleteChannel,
  getMyChannel,
  getChannelViewers,
};

async function getChannelViewers(req, res) {
  try {
    const channel = await Channel.findById(req.params.id);
    if (!channel)
      return res
        .status(404)
        .json({ success: false, message: "Không tìm thấy channel" });
    const { current, peak } = getChannelCounts(req.params.id);
    res.json({ success: true, data: { current, peak } });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function uploadBannerHandler(req, res) {
  uploadBanner(req, res, async function (err) {
    if (err) return res.status(400).json({ success: false, message: err.message });
    try {
      const { id } = req.params;
      const channel = await Channel.findById(id);
      if (!channel) return res.status(404).json({ success: false, message: "Không tìm thấy channel" });
      if (channel.owner.toString() !== req.userId.toString()) {
        return res.status(403).json({ success: false, message: "Không có quyền cập nhật kênh" });
      }
      if (!req.file) return res.status(400).json({ success: false, message: "Không có file" });
      const relative = `/uploads/banners/${req.file.filename}`;
      channel.banner = relative;
      await channel.save();
      res.json({ success: true, data: { banner: channel.banner } });
    } catch (e) {
      res.status(500).json({ success: false, message: "Lỗi server" });
    }
  });
}

module.exports.uploadBanner = uploadBannerHandler;
