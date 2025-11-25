const Stream = require("../models/Stream");

const rooms = new Map();
const peaks = new Map();
const deltas = new Map();
const manualCounts = new Map();

function join(io, socket, streamId) {
  const room = `stream:${streamId}`;
  socket.join(room);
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

module.exports = { attach, getCounts, incManual, decManual };
