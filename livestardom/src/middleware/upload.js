const path = require("path");
const fs = require("fs");
const multer = require("multer");

const avatarsDir = path.join(__dirname, "..", "uploads", "avatars");
if (!fs.existsSync(avatarsDir)) {
  fs.mkdirSync(avatarsDir, { recursive: true });
}
const postsDir = path.join(__dirname, "..", "uploads", "posts");
if (!fs.existsSync(postsDir)) {
  fs.mkdirSync(postsDir, { recursive: true });
}
const thumbnailsDir = path.join(__dirname, "..", "uploads", "thumbnails");
if (!fs.existsSync(thumbnailsDir)) {
  fs.mkdirSync(thumbnailsDir, { recursive: true });
}
const bannersDir = path.join(__dirname, "..", "uploads", "banners");
if (!fs.existsSync(bannersDir)) {
  fs.mkdirSync(bannersDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, avatarsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${req.userId}_${Date.now()}${ext}`;
    cb(null, name);
  },
});

const postStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, postsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${req.userId}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}${ext}`;
    cb(null, name);
  },
});

const thumbnailStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, thumbnailsDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${req.userId}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}${ext}`;
    cb(null, name);
  },
});

const bannerStorage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, bannersDir);
  },
  filename: function (req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const name = `${req.userId}_${Date.now()}_${Math.random()
      .toString(36)
      .slice(2)}${ext}`;
    cb(null, name);
  },
});

function fileFilter(req, file, cb) {
  const ok = /\.(png|jpg|jpeg|gif|webp)$/i.test(file.originalname);
  cb(ok ? null : new Error("File không hợp lệ"), ok);
}

function postFileFilter(req, file, cb) {
  const ok = /\.(png|jpg|jpeg|gif|webp|mp4|mov|webm|mkv)$/i.test(
    file.originalname
  );
  cb(ok ? null : new Error("File không hợp lệ"), ok);
}

const uploadAvatar = multer({
  storage,
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
}).single("avatar");
const uploadPost = multer({
  storage: postStorage,
  fileFilter: postFileFilter,
  limits: { fileSize: 50 * 1024 * 1024 },
}).array("attachments", 5);
const uploadStreamThumbnail = multer({
  storage: thumbnailStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).single("thumbnail");
const uploadBanner = multer({
  storage: bannerStorage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
}).single("banner");

module.exports = {
  uploadAvatar,
  uploadPost,
  uploadStreamThumbnail,
  uploadBanner,
};
