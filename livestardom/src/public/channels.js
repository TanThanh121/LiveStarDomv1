async function loadChannels() {
  const q = document.getElementById('q').value.trim();
  const category = document.getElementById('cat').value.trim();
  const page = document.getElementById('page').value || 1;
  const limit = document.getElementById('limit').value || 10;
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (category) params.set('category', category);
  params.set('page', page);
  params.set('limit', limit);
  try {
    const json = await apiFetch(`/api/channels?${params.toString()}`);
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
    const items = Array.isArray(json?.data) ? json.data : [];
    const list = document.getElementById('list');
    list.innerHTML = items.map(ch => `
      <div style="padding:8px;border-bottom:1px solid #eee">
        <div><strong>${ch.name}</strong> <small>@${ch.customURL||''}</small></div>
        <div style="color:#666">Followers: ${ch.followers||0} • Views: ${ch.totalViews||0}</div>
        <div style="margin-top:4px">
          <a href="/channel.html?id=${ch._id}">Xem theo ID</a>
          ${ch.customURL ? ` | <a href="/channel.html?url=${encodeURIComponent(ch.customURL)}">Xem theo URL</a>` : ''}
          ${ch._id ? ` | <a href="/channel-edit.html?id=${ch._id}">Sửa</a>` : ''}
        </div>
      </div>
    `).join('');
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

document.getElementById('btn-load').addEventListener('click', loadChannels);
window.addEventListener('DOMContentLoaded', loadChannels);
