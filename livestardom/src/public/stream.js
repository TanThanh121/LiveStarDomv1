async function apiFetch(path, options = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = localStorage.getItem("token");
  if (options.auth && token) headers["Authorization"] = `Bearer ${token}`;
  const res = await fetch(path, {
    method: options.method || "GET",
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  return res.json();
}

function out(el, data) {
  document.getElementById(el).textContent =
    typeof data === "string" ? data : JSON.stringify(data, null, 2);
}

function buildPlaybackUrl(stream) {
  const sp = stream.streamPath || "";
  const key = sp.split("/").pop();
  return `http://localhost:4000/live/${key}.m3u8`;
}

async function loadStream() {
  const channelId = document.getElementById("channelId").value.trim();
  if (!channelId) return out("out", "Chưa có channelId");
  try {
    const json = await apiFetch(`/api/streams/channel/${channelId}`);
    if (!json?.data) return out("out", "Channel không có stream đang live");
    out("out", json);
    const url = buildPlaybackUrl(json.data);
    const video = document.getElementById("player");
    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(url);
      hls.attachMedia(video);
    } else if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = url;
    } else {
      out("out", "Trình duyệt không hỗ trợ HLS");
    }
  } catch (e) {
    out("out", e.message);
  }
}

document.getElementById("btn-load").addEventListener("click", loadStream);
