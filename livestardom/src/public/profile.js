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
  } catch (e) {
    document.getElementById('out-profile').textContent = e.message;
  }
});