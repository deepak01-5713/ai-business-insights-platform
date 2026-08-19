const API_BASE = window.ARCHITECT_API_BASE || '';

function getToken() {
  return localStorage.getItem('token');
}

function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = headers['Content-Type'] || 'application/json';
  }

  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body:
      options.body instanceof FormData ||
      typeof options.body === 'string' ||
      options.body === undefined
        ? options.body
        : JSON.stringify(options.body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data.message || `Request failed (${response.status})`;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

window.ArchitectAPI = {
  getToken,
  setToken,

  async register(name, email, password) {
    const data = await request('/api/auth/register', {
      method: 'POST',
      body: { name, email, password },
    });
    setToken(data.token);
    return data;
  },

  async login(email, password) {
    const data = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setToken(data.token);
    return data;
  },

  async getMe() {
    return request('/api/auth/me');
  },

  async getDatasets() {
    return request('/api/datasets');
  },

  async getDatasetSummary(datasetId) {
    return request(`/api/datasets/${encodeURIComponent(datasetId)}/summary`);
  },

  async uploadDataset(datasetName, file) {
    const formData = new FormData();
    formData.append('dataset_name', datasetName);
    formData.append('dataset', file);
    return request('/api/datasets/upload', { method: 'POST', body: formData });
  },

  async generateInsight(datasetId) {
    return request('/api/insights/generate', {
      method: 'POST',
      body: { dataset_id: datasetId },
    });
  },

  async generateAllInsights(datasetId) {
    return request('/api/insights/generate-all', {
      method: 'POST',
      body: { dataset_id: datasetId },
    });
  },

  async getInsights(datasetId) {
    const query = datasetId ? `?dataset_id=${encodeURIComponent(datasetId)}` : '';
    return request(`/api/insights${query}`);
  },

  async generateReport(datasetId) {
    return request('/api/reports/generate', {
      method: 'POST',
      body: { dataset_id: datasetId },
    });
  },

  async getReports() {
    return request('/api/reports');
  },

  async getDashboard(datasetId) {
    const query = datasetId ? `?dataset_id=${encodeURIComponent(datasetId)}` : '';
    return request(`/api/analytics/dashboard${query}`);
  },

  async getAnalysis(datasetId) {
    const query = datasetId ? `?dataset_id=${encodeURIComponent(datasetId)}` : '';
    return request(`/api/analytics/analysis${query}`);
  },

  logout() {
    setToken(null);
    window.location.href = '/login.html';
  },
};
