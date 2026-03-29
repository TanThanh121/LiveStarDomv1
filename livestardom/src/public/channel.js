async function getById() {
  const id = document.getElementById('id').value.trim() || qs('id');
  if (!id) return (document.getElementById('out').textContent = 'Chưa có ID');
  try {
    const json = await apiFetch(`/api/channels/${id}`);
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
    window.__channelId = json?.data?.channel?._id || json?.data?._id || id;
    showFollowControls();
    await checkFollow();
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

async function getByUrl() {
  const url = document.getElementById('url').value.trim() || qs('url');
  if (!url) return (document.getElementById('out').textContent = 'Chưa có customURL');
  try {
    const json = await apiFetch(`/api/channels/@${encodeURIComponent(url)}`);
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
    window.__channelId = json?.data?.channel?._id || json?.data?._id;
    showFollowControls();
    await checkFollow();
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

document.getElementById('btn-get-id').addEventListener('click', getById);
document.getElementById('btn-get-url').addEventListener('click', getByUrl);
async function checkFollow() {
  const id = window.__channelId;
  if (!id) return;
  const statusEl = document.getElementById('follow-status');
  try {
    const json = await apiFetch(`/api/follows/${id}/check`, { auth: true });
    const isFollowing = !!(json?.data?.isFollowing);
    statusEl.textContent = isFollowing ? 'Đang theo dõi' : 'Chưa theo dõi';
    document.getElementById('btn-follow').style.display = isFollowing ? 'none' : 'inline-block';
    document.getElementById('btn-unfollow').style.display = isFollowing ? 'inline-block' : 'none';
  } catch (e) {
    statusEl.textContent = 'Cần đăng nhập để theo dõi';
  }
}

async function doFollow() {
  const id = window.__channelId; if (!id) return;
  try {
    await apiFetch(`/api/follows/${id}`, { method: 'POST', body: { notifications: true }, auth: true });
    await checkFollow();
  } catch (e) {
    alert(e.message);
  }
}

async function doUnfollow() {
  const id = window.__channelId; if (!id) return;
  try {
    await apiFetch(`/api/follows/${id}`, { method: 'DELETE', auth: true });
    await checkFollow();
  } catch (e) {
    alert(e.message);
  }
}

function showFollowControls() {
  const fc = document.getElementById('follow-controls');
  fc.style.display = 'flex';
}

document.getElementById('btn-follow').addEventListener('click', doFollow);
document.getElementById('btn-unfollow').addEventListener('click', doUnfollow);

window.addEventListener('DOMContentLoaded', () => { if (qs('id')) getById(); if (qs('url')) getByUrl(); });
