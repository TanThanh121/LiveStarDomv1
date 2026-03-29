document.getElementById('btn-create').addEventListener('click', async () => {
  const name = document.getElementById('name').value.trim();
  const customURL = document.getElementById('url').value.trim();
  const description = document.getElementById('desc').value.trim();
  const category = document.getElementById('category').value.trim();
  try {
    const json = await apiFetch('/api/channels', { method: 'POST', body: { name, customURL, description, category }, auth: true });
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
    const id = json?.data?.channel?._id;
    const url = json?.data?.channel?.customURL;
    document.getElementById('links').innerHTML = `${id ? `<a href="/channel.html?id=${id}">Xem theo ID</a>` : ''} ${url ? ` | <a href="/channel.html?url=${encodeURIComponent(url)}">Xem theo URL</a>` : ''} ${id ? ` | <a href="/channel-edit.html?id=${id}">Sửa</a>` : ''}`;
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
});