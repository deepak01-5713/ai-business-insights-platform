function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showToast(message, isError = false) {
  let toast = document.getElementById('appToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'appToast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.className = `fixed bottom-6 right-6 z-50 max-w-sm rounded-xl px-4 py-3 text-sm font-medium shadow-lg ${
    isError ? 'bg-error-container text-on-error-container' : 'bg-surface-container-high text-on-surface'
  }`;
  toast.style.display = 'block';
  setTimeout(() => {
    toast.style.display = 'none';
  }, 4000);
}

function setLoading(visible, message = 'Loading…') {
  let el = document.getElementById('pageLoading');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pageLoading';
    el.className =
      'fixed inset-0 z-50 flex items-center justify-center bg-surface-container-lowest/80 backdrop-blur-sm';
    el.innerHTML = `
      <div class="bg-surface-container px-8 py-6 rounded-xl text-center">
        <div class="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p class="text-sm text-on-surface-variant" id="pageLoadingText">${escapeHtml(message)}</p>
      </div>`;
    document.body.appendChild(el);
  }
  const text = document.getElementById('pageLoadingText');
  if (text) text.textContent = message;
  el.style.display = visible ? 'flex' : 'none';
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString();
}
