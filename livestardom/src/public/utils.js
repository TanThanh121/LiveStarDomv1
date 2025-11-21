async function apiFetch(path, { method = 'GET', headers = {}, body = undefined, auth = false } = {}) {
  const h = { 'Content-Type': 'application/json', ...headers };
  const token = getToken();
  if (auth && token) h['Authorization'] = `Bearer ${token}`;
  const res = await fetch(path, { method, headers: h, body: body ? JSON.stringify(body) : undefined });
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    throw new Error(typeof data === 'string' ? data : (data?.message || `HTTP ${res.status}`));
  }
  return data;
}

function qs(key) {
  const u = new URL(window.location.href);
  return u.searchParams.get(key);
}