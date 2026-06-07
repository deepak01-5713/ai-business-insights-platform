const PUBLIC_PAGES = ['/login.html', '/login'];

function isPublicPage() {
  return PUBLIC_PAGES.some((path) => window.location.pathname.endsWith(path.replace(/^\//, '')));
}

async function requireAuth() {
  if (!ArchitectAPI.getToken()) {
    window.location.href = '/login.html';
    return false;
  }

  try {
    await ArchitectAPI.getMe();
    return true;
  } catch {
    ArchitectAPI.setToken(null);
    window.location.href = '/login.html';
    return false;
  }
}

function redirectIfAuthed() {
  if (ArchitectAPI.getToken() && isPublicPage()) {
    window.location.href = '/dashboard.html';
  }
}

function formatCurrency(value) {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}k`;
  return `$${Number(value).toFixed(0)}`;
}

function formatUsers(value) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

function bindLogout() {
  document.querySelectorAll('[data-logout]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      ArchitectAPI.logout();
    });
  });
}

function bindNav() {
  const params = new URLSearchParams(window.location.search);
  const datasetQuery = params.get('dataset') ? `?dataset=${params.get('dataset')}` : '';

  const routes = {
    upload: '/upload.html',
    summary: `/summary.html${datasetQuery}`,
    dashboard: `/dashboard.html${datasetQuery}`,
    analysis: `/analysis.html${datasetQuery}`,
    login: '/login.html',
  };

  document.querySelectorAll('[data-nav]').forEach((el) => {
    const target = routes[el.dataset.nav];
    if (target) el.setAttribute('href', target);
  });
}
