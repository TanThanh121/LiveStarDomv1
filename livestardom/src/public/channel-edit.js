function fillForm(ch) {
  document.getElementById('name').value = ch?.name || '';
  document.getElementById('url').value = ch?.customURL || '';
  document.getElementById('desc').value = ch?.description || '';
  document.getElementById('category').value = ch?.category || '';
}

async function loadInfo() {
  const idInput = document.getElementById('id');
  const id = idInput.value.trim() || qs('id');
  if (!id) return (document.getElementById('out').textContent = 'Chưa có ID');
  idInput.value = id;
  try {
    const json = await apiFetch(`/api/channels/${id}`);
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
    fillForm(json?.data?.channel || json?.data || {});
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

async function save() {
  const id = document.getElementById('id').value.trim();
  if (!id) return (document.getElementById('out').textContent = 'Chưa có ID');
  const body = {
    name: document.getElementById('name').value.trim(),
    customURL: document.getElementById('url').value.trim(),
    description: document.getElementById('desc').value.trim(),
    category: document.getElementById('category').value.trim(),
  };
  try {
    const json = await apiFetch(`/api/channels/${id}`, { method: 'PUT', body, auth: true });
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

async function del() {
  const id = document.getElementById('id').value.trim();
  if (!id) return (document.getElementById('out').textContent = 'Chưa có ID');
  if (!confirm('Bạn chắc chắn muốn vô hiệu hóa kênh này?')) return;
  try {
    const json = await apiFetch(`/api/channels/${id}`, { method: 'DELETE', auth: true });
    document.getElementById('out').textContent = JSON.stringify(json, null, 2);
  } catch (e) {
    document.getElementById('out').textContent = e.message;
  }
}

document.getElementById('btn-load').addEventListener('click', loadInfo);
document.getElementById('btn-save').addEventListener('click', save);
document.getElementById('btn-delete').addEventListener('click', del);
window.addEventListener('DOMContentLoaded', loadInfo);