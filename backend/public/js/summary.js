document.addEventListener('DOMContentLoaded', async () => {
  if (!(await requireAuth())) return;
  bindNav();
  bindLogout();

  const params = new URLSearchParams(window.location.search);
  const datasetId = params.get('dataset');
  const errorEl = document.getElementById('summaryError');

  if (!datasetId) {
    if (errorEl) {
      errorEl.textContent = 'No dataset selected. Upload a CSV first.';
      errorEl.classList.remove('hidden');
    }
    return;
  }

  setLoading(true, 'Building dataset profile…');

  try {
    const { data } = await ArchitectAPI.getDatasetSummary(datasetId);
    const s = data.summary;

    document.getElementById('summaryDatasetName').textContent = data.dataset_name;
    document.getElementById('summarySubtitle').textContent = `Profile generated from ${s.row_count} rows`;
    document.getElementById('summaryUploadedAt').textContent = formatDate(data.uploaded_at);
    document.getElementById('summaryRows').textContent = s.row_count;
    document.getElementById('summaryColumns').textContent = s.column_count;
    document.getElementById('summaryMissing').textContent = s.missing_values_total;
    document.getElementById('summaryFileSize').textContent =
      data.file_size_mb != null ? `${data.file_size_mb} MB` : '—';

    renderColumnList('summaryNumericCols', s.numeric_columns, 'No numeric columns detected');
    renderColumnList('summaryCategoricalCols', s.categorical_columns, 'No categorical columns detected');
    renderPreview('summaryPreviewWrap', s.preview);
    renderInsights('summaryInsights', s.generated_insights);

    const dashUrl = `/dashboard.html?dataset=${datasetId}`;
    const analysisUrl = `/analysis.html?dataset=${datasetId}`;
    document.getElementById('goDashboardBtn').href = dashUrl;
    document.getElementById('goAnalysisBtn').href = analysisUrl;
  } catch (err) {
    if (errorEl) {
      errorEl.textContent = err.message;
      errorEl.classList.remove('hidden');
    }
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
});

function renderColumnList(id, items, emptyText) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!items?.length) {
    el.innerHTML = `<li class="text-on-surface-variant">${escapeHtml(emptyText)}</li>`;
    return;
  }
  el.innerHTML = items.map((c) => `<li class="text-on-surface">• ${escapeHtml(c)}</li>`).join('');
}

function renderPreview(containerId, preview) {
  const wrap = document.getElementById(containerId);
  if (!wrap || !preview?.length) {
    if (wrap) wrap.innerHTML = '<p class="text-sm text-on-surface-variant p-4">No preview available.</p>';
    return;
  }
  const cols = Object.keys(preview[0]);
  wrap.innerHTML = `
    <table class="w-full text-left text-xs">
      <thead><tr class="text-on-surface-variant uppercase tracking-wider">${cols.map((c) => `<th class="p-3">${escapeHtml(c)}</th>`).join('')}</tr></thead>
      <tbody>${preview.map((row) => `<tr class="border-t border-white/5">${cols.map((c) => `<td class="p-3">${escapeHtml(row[c])}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
}

function renderInsights(id, insights) {
  const el = document.getElementById(id);
  if (!el) return;
  if (!insights?.length) {
    el.innerHTML = '<p class="text-on-surface-variant">No insights generated yet.</p>';
    return;
  }
  el.innerHTML = insights
    .map(
      (i) => `
    <div class="p-3 bg-surface-container-low rounded-lg border-l-2 border-primary">
      <p class="text-[10px] uppercase text-primary font-bold mb-1">${escapeHtml(i.type)}</p>
      <p>${escapeHtml(i.text)}</p>
    </div>`
    )
    .join('');
}
