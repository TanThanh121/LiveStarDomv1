async function getById() {
  const id = document.getElementById('id').value.trim() || qs('id');
  if (!id) return (document.getElementById('out').textContent = 'Chưa có ID');
  try {
    const json = await apiFetch(`/api/channels/${id}`);
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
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
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

document.getElementById('btn-get-id').addEventListener('click', getById);
document.getElementById('btn-get-url').addEventListener('click', getByUrl);
window.addEventListener('DOMContentLoaded', () => { if (qs('id')) getById(); if (qs('url')) getByUrl(); });