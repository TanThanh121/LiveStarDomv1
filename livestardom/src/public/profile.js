document.getElementById('btn-profile').addEventListener('click', async () => {
  try {
    // ưu tiên /api/users/profile, fallback /api/auth/me
    let json;
    try {
      json = await apiFetch('/api/users/profile', { auth: true });
    } catch (_) {
      json = await apiFetch('/api/auth/me', { auth: true });
    }
    document.getElementById('out-profile').textContent = JSON.stringify(json, null, 2);
    const user = json?.data?.user || json?.data?.user;
    const si = document.getElementById('stream-info');
    si.textContent = user && user.streamKey ? `Stream Key: ${user.streamKey}` : 'Chưa có stream key';
  } catch (e) {
    document.getElementById('out-profile').textContent = e.message;
  }
});

document.getElementById('btn-become').addEventListener('click', async () => {
  try {
    const json = await apiFetch('/api/users/streamer', { method: 'PUT', auth: true });
    document.getElementById('stream-info').textContent = json?.data?.streamKey ? `Stream Key: ${json.data.streamKey}` : 'Không có stream key';
  } catch (e) {
    document.getElementById('stream-info').textContent = e.message;
  }
});

document.getElementById('btn-rotate').addEventListener('click', async () => {
  try {
    const json = await apiFetch('/api/users/stream-key/rotate', { method: 'POST', auth: true });
    document.getElementById('stream-info').textContent = json?.data?.streamKey ? `Stream Key: ${json.data.streamKey}` : 'Không có stream key';
  } catch (e) {
    document.getElementById('stream-info').textContent = e.message;
  }
});

document.getElementById('btn-upload').addEventListener('click', async () => {
  try {
    const file = document.getElementById('inp-avatar').files[0];
    if (!file) {
      document.getElementById('out-upload').textContent = 'Chưa chọn file';
      return;
    }
    const fd = new FormData();
    fd.append('avatar', file);
    const token = localStorage.getItem('livestardom_token') || '';
    const res = await fetch('/api/users/avatar', { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: fd });
    const json = await res.json();
    document.getElementById('out-upload').textContent = JSON.stringify(json, null, 2);
    if (json?.data?.avatar) {
      document.getElementById('avatar-preview').src = json.data.avatar;
    }
  } catch (e) {
    document.getElementById('out-upload').textContent = e.message;
  }
});
