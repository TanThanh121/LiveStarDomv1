document.getElementById('btn-register').addEventListener('click', async () => {
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  try {
    const json = await apiFetch('/api/auth/register', { method: 'POST', body: { username, email, password } });
    document.getElementById('out-register').textContent = JSON.stringify(json, null, 2);
  } catch (e) {
    document.getElementById('out-register').textContent = e.message;
  }
});

document.getElementById('btn-login').addEventListener('click', async () => {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  try {
    const json = await apiFetch('/api/auth/login', { method: 'POST', body: { email, password } });
    if (json?.token) setToken(json.token);
    document.getElementById('out-login').textContent = JSON.stringify(json, null, 2);
  } catch (e) {
    document.getElementById('out-login').textContent = e.message;
  }
});