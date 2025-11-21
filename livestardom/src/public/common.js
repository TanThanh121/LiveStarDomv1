const TOKEN_KEY = 'livestardom_token';
const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
const setToken = (t) => { localStorage.setItem(TOKEN_KEY, t); updateTokenChip(); };
const clearToken = () => { localStorage.removeItem(TOKEN_KEY); updateTokenChip(); };

function updateTokenChip() {
  const el = document.getElementById('token-chip');
  if (!el) return;
  const t = getToken();
  el.textContent = t ? `Token: ${t.slice(0, 16)}...` : 'Token: (chưa có)';
}

function renderNav(active) {
  const header = document.querySelector('header');
  if (!header) return;
  header.innerHTML = `
    <div class="container">
      <nav class="nav">
        <a href="/" class="${active==='home'?'active':''}">Home</a>
        <a href="/auth.html" class="${active==='auth'?'active':''}">Auth</a>
        <a href="/profile.html" class="${active==='profile'?'active':''}">Profile</a>
        <a href="/channels.html" class="${active==='channels'?'active':''}">Channels</a>
        <a href="/channel-create.html" class="${active==='create'?'active':''}">Create Channel</a>
        <span id="token-chip" class="token"></span>
        <button id="btn-logout" style="margin-left:4px">Logout</button>
      </nav>
    </div>`;
  updateTokenChip();
  const btn = document.getElementById('btn-logout');
  if (btn) btn.addEventListener('click', () => { clearToken(); alert('Đã logout và xóa token'); });
}