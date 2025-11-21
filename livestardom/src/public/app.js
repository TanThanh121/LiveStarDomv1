(() => {
  const out = (id, data) => {
    const el = document.getElementById(id);
    el.textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  };

  const tokenKey = 'livestardom_token';
  const getToken = () => localStorage.getItem(tokenKey) || '';
  const setToken = (t) => { localStorage.setItem(tokenKey, t); renderTokenStatus(); };
  const renderTokenStatus = () => {
    const t = getToken();
    document.getElementById('token-status').textContent = t ? `${t.slice(0, 16)}...` : '(chưa có)';
  };

  const headersJson = (auth = true) => {
    const h = { 'Content-Type': 'application/json' };
    if (auth && getToken()) h['Authorization'] = `Bearer ${getToken()}`;
    return h;
  };

  // Register
  document.getElementById('btn-register').addEventListener('click', async () => {
    const username = document.getElementById('reg-username').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST', headers: headersJson(false),
        body: JSON.stringify({ username, email, password })
      });
      const json = await res.json();
      out('out-register', json);
    } catch (e) { out('out-register', { error: e.message }); }
  });

  // Login
  document.getElementById('btn-login').addEventListener('click', async () => {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST', headers: headersJson(false),
        body: JSON.stringify({ email, password })
      });
      const json = await res.json();
      if (json && json.token) setToken(json.token);
      out('out-login', json);
    } catch (e) { out('out-login', { error: e.message }); }
  });

  // Create Channel
  document.getElementById('btn-create-channel').addEventListener('click', async () => {
    const name = document.getElementById('ch-name').value.trim();
    const customURL = document.getElementById('ch-url').value.trim();
    const description = document.getElementById('ch-desc').value.trim();
    const category = document.getElementById('ch-category').value.trim();
    try {
      const res = await fetch('/api/channels', {
        method: 'POST', headers: headersJson(true),
        body: JSON.stringify({ name, customURL, description, category })
      });
      const json = await res.json();
      out('out-create-channel', json);
      // autofill ID for quick testing
      const id = json?.data?.channel?._id;
      if (id) document.getElementById('get-id').value = id;
    } catch (e) { out('out-create-channel', { error: e.message }); }
  });

  // List Channels
  document.getElementById('btn-list-channels').addEventListener('click', async () => {
    const q = document.getElementById('ch-q').value.trim();
    const category = document.getElementById('ch-cat').value.trim();
    const page = document.getElementById('ch-page').value || 1;
    const limit = document.getElementById('ch-limit').value || 10;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    params.set('page', page);
    params.set('limit', limit);
    try {
      const res = await fetch(`/api/channels?${params.toString()}`, { headers: headersJson(false) });
      const json = await res.json();
      out('out-list-channels', json);
    } catch (e) { out('out-list-channels', { error: e.message }); }
  });

  // Get by ID
  document.getElementById('btn-get-by-id').addEventListener('click', async () => {
    const id = document.getElementById('get-id').value.trim();
    if (!id) return out('out-get-id', { error: 'Chưa nhập ID' });
    try {
      const res = await fetch(`/api/channels/${id}`, { headers: headersJson(false) });
      const json = await res.json();
      out('out-get-id', json);
    } catch (e) { out('out-get-id', { error: e.message }); }
  });

  // Get by customURL
  document.getElementById('btn-get-by-url').addEventListener('click', async () => {
    const url = document.getElementById('get-url').value.trim();
    if (!url) return out('out-get-url', { error: 'Chưa nhập customURL' });
    try {
      const res = await fetch(`/api/channels/@${encodeURIComponent(url)}`, { headers: headersJson(false) });
      const json = await res.json();
      out('out-get-url', json);
    } catch (e) { out('out-get-url', { error: e.message }); }
  });

  renderTokenStatus();
})();