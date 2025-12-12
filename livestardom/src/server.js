const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const mongoose = require("mongoose");
require("dotenv").config();

const app = express();
const httpServer = http.createServer(app);

// Middleware
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
// Serve static frontend for quick API testing
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
const mediaRoot = process.env.MEDIA_ROOT
  ? path.resolve(process.env.MEDIA_ROOT)
  : path.join(process.cwd(), "media");
app.use("/live", express.static(path.join(mediaRoot, "live")));

// Database connection
const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error("MONGODB_URI is not defined in environment variables");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB Atlas connected successfully");
    console.log(
      "📊 Database:",
      process.env.MONGODB_URI.split("/")[3].split("?")[0]
    );
  } catch (error) {
    console.error("❌ MongoDB connection error:", error.message);
    process.exit(1);
  }
};

// Routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const channelRoutes = require("./routes/channels");
const followRoutes = require("./routes/follows");
const streamRoutes = require("./routes/streams");
const scheduleRoutes = require("./routes/schedules");
const chatRoutes = require("./routes/chats");
const walletRoutes = require("./routes/wallet");
const postRoutes = require("./routes/posts");
const notificationRoutes = require("./routes/notifications");
const leaderboardRoutes = require("./routes/leaderboard");

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/channels", channelRoutes);
app.use("/api/follows", followRoutes);
app.use("/api/streams", streamRoutes);
app.use("/api/schedules", scheduleRoutes);
app.use("/api/chats", chatRoutes);
app.use("/api/wallet", walletRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/leaderboard", leaderboardRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error("Server error:", error);
  res.status(500).json({
    success: false,
    message: "Internal server error",
    error: process.env.NODE_ENV === "development" ? error.message : undefined,
  });
});

// Start server
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDB();
    const { Server } = require("socket.io");
    const io = new Server(httpServer, { cors: { origin: "*" } });
    app.set("io", io);
    require("./realtime/viewers").attach(io);
    if (process.env.ENABLE_NMS === "true") {
      try {
        const { startNMS } = require("./media/nms");
        const nms = startNMS(io);
        app.set("nms", nms);
        console.log(
          "🎬 NodeMediaServer started: RTMP rtmp://localhost:1940/live , HLS http://localhost:4000/live/<key>.m3u8"
        );
      } catch (e) {
        console.log("⚠️ NodeMediaServer not started:", e.message);
      }
    } else {
      console.log("⏭️ NMS disabled (set ENABLE_NMS=true to enable)");
    }
    httpServer.listen(PORT, () => {
      console.log(`🚀 Server is running on port ${PORT}`);
      console.log(`📍 Health check: http://localhost:${PORT}/health`);
      console.log(`🔐 Auth endpoints:`);
      console.log(`   POST http://localhost:${PORT}/api/auth/register`);
      console.log(`   POST http://localhost:${PORT}/api/auth/login`);
      console.log(`   GET  http://localhost:${PORT}/api/auth/me`);
      console.log(`📺 Channel endpoints:`);
      console.log(`   GET  http://localhost:${PORT}/api/channels`);
      console.log(`   GET  http://localhost:${PORT}/api/channels/@{customURL}`);
      console.log(`   GET  http://localhost:${PORT}/api/channels/{id}`);
      console.log(`   POST http://localhost:${PORT}/api/channels`);
      console.log(`   PUT  http://localhost:${PORT}/api/channels/{id}`);
      console.log(`   DELETE http://localhost:${PORT}/api/channels/{id}`);
      console.log(`👥 Follow endpoints:`);
      console.log(`   GET  http://localhost:${PORT}/api/follows/me`);
      console.log(
        `   GET  http://localhost:${PORT}/api/follows/{id}/followers`
      );
      console.log(`   GET  http://localhost:${PORT}/api/follows/{id}/check`);
      console.log(`   POST http://localhost:${PORT}/api/follows/{id}`);
      console.log(`   DELETE http://localhost:${PORT}/api/follows/{id}`);
      console.log(
        `   PUT  http://localhost:${PORT}/api/follows/{id}/notifications`
      );
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
