const Stream = require("../models/Stream");

const rooms = new Map();
const peaks = new Map();
const deltas = new Map();
const manualCounts = new Map();
const streamChannel = new Map();
const channelRooms = new Map();
const channelStreams = new Map();
const channelPeaks = new Map();

async function join(io, socket, streamId) {
  const room = `stream:${streamId}`;
  socket.join(room);
  socket.join(`chat:${streamId}`);
  socket.data.streamId = streamId;
  if (!rooms.has(streamId)) rooms.set(streamId, new Set());
  const set = rooms.get(streamId);
  if (!set.has(socket.id)) {
    set.add(socket.id);
    const c = manualCounts.has(streamId)
      ? manualCounts.get(streamId) + 1
      : set.size;
    if (manualCounts.has(streamId)) manualCounts.set(streamId, c);
    const p = peaks.get(streamId) || 0;
    if (c > p) peaks.set(streamId, c);
    if (!deltas.has(streamId)) deltas.set(streamId, { inc: 0, dec: 0 });
    const d = deltas.get(streamId);
    d.inc += 1;
  }
  let ch = streamChannel.get(streamId);
  if (!ch) {
    const isObjectId =
      typeof streamId === "string" && /^[0-9a-fA-F]{24}$/.test(streamId);
    if (isObjectId) {
      try {
        const s = await Stream.findById(streamId).select("channel isLive");
        if (!s || !s.isLive) return;
        ch = String(s.channel);
        streamChannel.set(streamId, ch);
        if (!channelStreams.has(ch)) channelStreams.set(ch, new Set());
        channelStreams.get(ch).add(streamId);
      } catch (_) {}
    }
  }
  if (ch) {
    const chRoom = `channel:${ch}`;
    socket.join(chRoom);
    if (!channelRooms.has(ch)) channelRooms.set(ch, new Set());
    channelRooms.get(ch).add(socket.id);
  }
}

function leave(io, socket) {
  const streamId = socket.data.streamId;
  if (!streamId) return;
  const set = rooms.get(streamId);
  if (!set) return;
  if (set.has(socket.id)) {
    set.delete(socket.id);
    if (manualCounts.has(streamId)) {
      const c = Math.max(0, manualCounts.get(streamId) - 1);
      manualCounts.set(streamId, c);
    }
    if (!deltas.has(streamId)) deltas.set(streamId, { inc: 0, dec: 0 });
    const d = deltas.get(streamId);
    d.dec += 1;
  }
}

function attach(io) {
  io.on("connection", (socket) => {
    socket.on("join_stream", ({ streamId }) => {
      if (typeof streamId === "string") join(io, socket, streamId);
    });
    socket.on("leave_stream", () => leave(io, socket));
    socket.on("disconnect", () => leave(io, socket));
    socket.on("join", (streamId) => {
      if (typeof streamId === "string") join(io, socket, streamId);
    });
    socket.on("leave", () => leave(io, socket));
    socket.on("typing", (data) => {
      const room = typeof data === "string" ? data : String(data?.room || "");
      const user =
        typeof data === "string" ? "Khách" : String(data?.user || "Khách");
      if (room) io.to(`chat:${room}`).emit("typing", user);
    });
    socket.on("stopTyping", (data) => {
      const room = typeof data === "string" ? data : String(data?.room || "");
      const user =
        typeof data === "string" ? "Khách" : String(data?.user || "Khách");
      if (room) io.to(`chat:${room}`).emit("stopTyping", user);
    });
    socket.on("join_user", (data) => {
      const userId =
        typeof data === "string" ? data : String(data?.userId || "");
      if (userId) {
        socket.join(`user:${userId}`);
        socket.data.userId = userId;
      }
    });
    socket.on("leave_user", () => {
      const uid = socket.data.userId;
      if (uid) socket.leave(`user:${uid}`);
      socket.data.userId = undefined;
    });
  });
  setInterval(() => {
    for (const [streamId, set] of rooms.entries()) {
      const room = `stream:${streamId}`;
      const current = manualCounts.has(streamId)
        ? manualCounts.get(streamId)
        : set.size;
      const peak = peaks.get(streamId) || current;
      io.to(room).emit("viewer_count", { streamId, current, peak });
    }
    for (const [ch, sockets] of channelRooms.entries()) {
      const chRoom = `channel:${ch}`;
      const sids = channelStreams.get(ch) || new Set();
      let total = 0;
      for (const sid of sids) {
        total += manualCounts.has(sid)
          ? manualCounts.get(sid)
          : rooms.has(sid)
          ? rooms.get(sid).size
          : 0;
      }
      const cpeak = channelPeaks.get(ch) || 0;
      if (total > cpeak) channelPeaks.set(ch, total);
      io.to(chRoom).emit("channel_viewer_count", {
        channelId: ch,
        current: total,
        peak: channelPeaks.get(ch) || total,
      });
    }
  }, 2000);

  setInterval(async () => {
    for (const [streamId, d] of deltas.entries()) {
      const inc = d.inc || 0;
      const dec = d.dec || 0;
      if (inc === 0 && dec === 0) continue;
      try {
        await Stream.applyViewersDelta(streamId, inc, dec);
      } catch {}
      d.inc = 0;
      d.dec = 0;
    }
  }, 5000);
}

function getCounts(streamId) {
  const current = manualCounts.has(streamId)
    ? manualCounts.get(streamId)
    : rooms.has(streamId)
    ? rooms.get(streamId).size
    : 0;
  const peak = peaks.get(streamId) || current;
  return { current, peak };
}

function getChannelCounts(channelId) {
  const sids = channelStreams.get(String(channelId)) || new Set();
  let total = 0;
  for (const sid of sids) {
    total += manualCounts.has(sid)
      ? manualCounts.get(sid)
      : rooms.has(sid)
      ? rooms.get(sid).size
      : 0;
  }
  const peak = channelPeaks.get(String(channelId)) || total;
  return { current: total, peak };
}

function incManual(streamId) {
  manualCounts.set(streamId, (manualCounts.get(streamId) || 0) + 1);
  if (!deltas.has(streamId)) deltas.set(streamId, { inc: 0, dec: 0 });
  const d = deltas.get(streamId);
  d.inc += 1;
  const c = manualCounts.get(streamId);
  const p = peaks.get(streamId) || 0;
  if (c > p) peaks.set(streamId, c);
}

function decManual(streamId) {
  manualCounts.set(
    streamId,
    Math.max(0, (manualCounts.get(streamId) || 0) - 1)
  );
  if (!deltas.has(streamId)) deltas.set(streamId, { inc: 0, dec: 0 });
  const d = deltas.get(streamId);
  d.dec += 1;
}

module.exports = { attach, getCounts, getChannelCounts, incManual, decManual };
