const path = require("path");
const fs = require("fs");
const mongoose = require("mongoose");
const NodeMediaServer = require("node-media-server");
const { spawn } = require("child_process");

function startNMS(ioArg) {
  const ffmpegPath = process.env.FFMPEG_PATH || "ffmpeg";
  const mediaRoot = process.env.MEDIA_ROOT
    ? path.resolve(process.env.MEDIA_ROOT)
    : path.join(process.cwd(), "media");
  console.log("[NMS] ffmpeg:", ffmpegPath);
  console.log("[NMS] mediaRoot:", mediaRoot);
  try {
    if (!fs.existsSync(mediaRoot)) fs.mkdirSync(mediaRoot, { recursive: true });
    const liveDir = path.join(mediaRoot, "live");
    if (!fs.existsSync(liveDir)) fs.mkdirSync(liveDir, { recursive: true });
  } catch {}

  const config = {
    rtmp: {
      port: 1940,
      chunk_size: 60000,
      gop_cache: true,
      ping: 30,
      ping_timeout: 60,
    },
    http: {
      port: 8080,
      mediaroot: mediaRoot,
      allow_origin: "*",
    },
    // disable built-in trans tasks; use manual ffmpeg spawn for deterministic output
  };

  const nms = new NodeMediaServer(config);
  const ffmpegProcs = new Map();
  const publishSessions = new Map();
  nms.__publishSessions = publishSessions;

  nms.on("prePublish", async (session) => {
    try {
      const key = String(
        session.streamName || (session.streamPath || "").split("/").pop()
      );
      console.log("[NMS] prePublish key:", key, "path:", session.streamPath);
      const User = mongoose.model("User");
      const Channel = mongoose.model("Channel");
      const Stream = mongoose.model("Stream");

      const user = await User.findOne({ streamKey: key });
      if (!user) return session.close();
      const channel = await Channel.findOne({ owner: user._id });
      if (!channel) return session.close();
      const existingLive = await Stream.findOne({
        channel: channel._id,
        isLive: true,
      });
      if (existingLive) return session.close();

      const requireArm = process.env.REQUIRE_ARM === "true";
      if (requireArm) {
        const armedUntil = channel.liveArmedUntil
          ? new Date(channel.liveArmedUntil).getTime()
          : 0;
        const now = Date.now();
        if (!armedUntil || armedUntil < now) {
          return session.close();
        }
      }

      let pending = await Stream.findOne({
        channel: channel._id,
        isLive: false,
        streamKey: key,
      });
      if (!pending && requireArm) return session.close();
      if (pending) {
        pending.isLive = true;
        pending.streamPath = session.streamPath;
        pending.startedAt = new Date();
        await pending.save();
        const User = mongoose.model("User");
        await User.findByIdAndUpdate(user._id, { isLive: true });
        try {
          const Follow = mongoose.model("Follow");
          const Notification = mongoose.model("Notification");
          const followers = await Follow.find({
            following: channel._id,
            isActive: true,
            notifications: true,
          })
            .select("follower")
            .lean();
          const recipientIds = followers.map((f) => String(f.follower));
          if (recipientIds.length > 0) {
            const title = "Stream đã bắt đầu";
            const content = `${channel.name || "Kênh"} đang live: ${
              pending.title || "Live"
            }`;
            const bulk = await Notification.createBulkNotifications(
              recipientIds,
              {
                sender: user._id,
                type: "stream_started",
                title,
                content,
                relatedResource: {
                  resourceType: "stream",
                  resourceId: pending._id,
                },
                metadata: { channelId: String(channel._id) },
              }
            );
            if (ioArg)
              for (const n of bulk.notifications) {
                ioArg.to(`user:${String(n.recipient)}`).emit("notification", {
                  id: String(n._id),
                  type: n.type,
                  title: n.title,
                  content: n.content,
                  createdAt: n.createdAt,
                  relatedResource: n.relatedResource,
                });
              }
          }
        } catch {}
      } else {
        const data = {
          title: "Live",
          description: "Live",
          channel: channel._id,
          streamer: user._id,
          category: channel.category || "gaming",
          tags: channel.tags || [],
          streamPath: session.streamPath,
          streamKey: key,
        };
        const created = await Stream.createStream(data);
        try {
          const Follow = mongoose.model("Follow");
          const Notification = mongoose.model("Notification");
          const followers = await Follow.find({
            following: channel._id,
            isActive: true,
            notifications: true,
          })
            .select("follower")
            .lean();
          const recipientIds = followers.map((f) => String(f.follower));
          if (recipientIds.length > 0) {
            const title = "Stream đã bắt đầu";
            const content = `${channel.name || "Kênh"} đang live: ${
              created.title || "Live"
            }`;
            const bulk = await Notification.createBulkNotifications(
              recipientIds,
              {
                sender: user._id,
                type: "stream_started",
                title,
                content,
                relatedResource: {
                  resourceType: "stream",
                  resourceId: created._id,
                },
                metadata: { channelId: String(channel._id) },
              }
            );
            if (ioArg)
              for (const n of bulk.notifications) {
                ioArg.to(`user:${String(n.recipient)}`).emit("notification", {
                  id: String(n._id),
                  type: n.type,
                  title: n.title,
                  content: n.content,
                  createdAt: n.createdAt,
                  relatedResource: n.relatedResource,
                });
              }
          }
        } catch {}
      }
      try {
        channel.liveArmedUntil = null;
        await channel.save();
      } catch {}
      try {
        publishSessions.set(String(key), session);
      } catch {}
      try {
        const inputUrl = `rtmp://127.0.0.1:1940/live/${key}`;
        const outDir = path.join(mediaRoot, "live", key);
        if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
        const outTpl = path.join(outDir, "%v", "index.m3u8");
        const segTpl = path.join(outDir, "%v", "segment_%03d.ts");
        const masterName = "index.m3u8";
        const args = [
          "-y",
          "-i",
          inputUrl,
          "-filter_complex",
          "[0:v]split=3[v1][v2][v3];[v1]scale=-2:720[v1o];[v2]scale=-2:480[v2o];[v3]scale=-2:360[v3o]",
          "-map",
          "[v1o]",
          "-map",
          "a:0",
          "-map",
          "[v2o]",
          "-map",
          "a:0",
          "-map",
          "[v3o]",
          "-map",
          "a:0",
          "-c:v",
          "libx264",
          "-c:a",
          "aac",
          "-b:v:0",
          "2800k",
          "-maxrate:v:0",
          "3000k",
          "-bufsize:v:0",
          "4200k",
          "-b:a:0",
          "128k",
          "-b:v:1",
          "1400k",
          "-maxrate:v:1",
          "1600k",
          "-bufsize:v:1",
          "2400k",
          "-b:a:1",
          "96k",
          "-b:v:2",
          "800k",
          "-maxrate:v:2",
          "900k",
          "-bufsize:v:2",
          "1200k",
          "-b:a:2",
          "64k",
          "-preset",
          "veryfast",
          "-tune",
          "zerolatency",
          "-f",
          "hls",
          "-hls_time",
          "2",
          "-hls_list_size",
          "6",
          "-hls_flags",
          "delete_segments+independent_segments",
          "-master_pl_name",
          masterName,
          "-var_stream_map",
          "v:0,name:720p a:0,agroup:aud v:1,name:480p a:1,agroup:aud v:2,name:360p a:2,agroup:aud",
          "-hls_segment_filename",
          segTpl,
          outTpl,
        ];
        const proc = spawn(ffmpegPath, args, { stdio: "ignore" });
        ffmpegProcs.set(key, proc);
        proc.on("exit", () => {
          ffmpegProcs.delete(key);
        });
      } catch {}
    } catch (_) {
      try {
        session.close();
      } catch {}
    }
  });

  nms.on("donePublish", async (session) => {
    try {
      const key = String(
        session.streamName || (session.streamPath || "").split("/").pop()
      );
      const User = mongoose.model("User");
      const Stream = mongoose.model("Stream");
      const user = await User.findOne({ streamKey: key });
      if (!user) return;
      const live = await Stream.findOne({ streamer: user._id, isLive: true });
      if (!live) return;
      await Stream.endStream(live._id, user._id);
      try {
        publishSessions.delete(String(key));
      } catch {}
      const proc = ffmpegProcs.get(key);
      if (proc) {
        try {
          proc.kill("SIGTERM");
        } catch {}
        ffmpegProcs.delete(key);
      }
    } catch (_) {}
  });

  nms.run();
  return nms;
}

module.exports = { startNMS };
