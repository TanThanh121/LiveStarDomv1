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

module.exports = { uploadAvatar, uploadPost };
