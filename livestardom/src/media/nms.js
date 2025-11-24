const path = require("path");
const mongoose = require("mongoose");
const NodeMediaServer = require("node-media-server");

function startNMS() {
  const ffmpegPath = process.env.FFMPEG_PATH || "ffmpeg";
  const config = {
    rtmp: {
      port: 1935,
      chunk_size: 60000,
      gop_cache: true,
      ping: 30,
      ping_timeout: 60,
    },
    http: {
      port: 8000,
      mediaroot: path.join(process.cwd(), "media"),
      allow_origin: "*",
    },
    trans: {
      ffmpeg: ffmpegPath,
      tasks: [
        {
          app: "live",
          hls: true,
          hlsFlags: "[hls_time=2:hls_list_size=6:hls_flags=delete_segments]",
        },
      ],
    },
  };

  const nms = new NodeMediaServer(config);

  nms.on("prePublish", async (id, streamPath) => {
    try {
      const key = streamPath.split("/").pop();
      const User = mongoose.model("User");
      const Channel = mongoose.model("Channel");
      const Stream = mongoose.model("Stream");

      const user = await User.findOne({ streamKey: key });
      if (!user) return nms.getSession(id).reject();
      const channel = await Channel.findOne({ owner: user._id });
      if (!channel) return nms.getSession(id).reject();
      const existingLive = await Stream.findOne({
        channel: channel._id,
        isLive: true,
      });
      if (existingLive) return nms.getSession(id).reject();

      const data = {
        title: "Live",
        description: "Live",
        channel: channel._id,
        streamer: user._id,
        category: channel.category || "gaming",
        tags: channel.tags || [],
        streamPath,
        streamKey: key,
      };
      await Stream.createStream(data);
    } catch (_) {
      nms.getSession(id).reject();
    }
  });

  nms.on("donePublish", async (id, streamPath) => {
    try {
      const key = streamPath.split("/").pop();
      const User = mongoose.model("User");
      const Stream = mongoose.model("Stream");
      const user = await User.findOne({ streamKey: key });
      if (!user) return;
      const live = await Stream.findOne({ streamer: user._id, isLive: true });
      if (!live) return;
      await Stream.endStream(live._id, user._id);
    } catch (_) {}
  });

  nms.run();
  return nms;
}

module.exports = { startNMS };
