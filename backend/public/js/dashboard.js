document.addEventListener('DOMContentLoaded', async () => {
  if (!(await requireAuth())) return;
  bindNav();
  bindLogout();

  const params = new URLSearchParams(window.location.search);
  const datasetId = params.get('dataset');
  const errorBanner = document.getElementById('dashboardError');
  const emptyState = document.getElementById('dashboardEmpty');

  setLoading(true, 'Loading dataset metrics…');

  try {
    const dashboard = await ArchitectAPI.getDashboard(datasetId);

    if (!dashboard.has_dataset) {
      if (errorBanner) {
        errorBanner.textContent = 'No dataset uploaded yet. Start by uploading a CSV file.';
        errorBanner.classList.remove('hidden');
      }
      document.getElementById('dashboardSubtitle').textContent =
        'Upload a CSV to see row counts, column profiles, and charts.';
      return;
    }

    const { dataset, profile, dynamic_kpis, distribution, trend, preview, record_sample, metrics, recent_activity } =
      dashboard;
    const activeId = dataset._id;

    document.getElementById('dashboardTitle').textContent = dataset.dataset_name;
    document.getElementById('dashboardSubtitle').textContent = `Uploaded ${formatDate(dataset.uploaded_at)} · ${profile.row_count} rows · ${profile.column_count} columns`;

    renderDatasetMeta(profile, dataset);
    renderKpiCards(dynamic_kpis, trend);
    renderSegments(distribution, profile.categorical_columns[0]);
    renderTrendChart(trend, profile.trends?.[0]?.column);
    renderStreams(record_sample);
    renderPreview('dataPreviewTable', preview);
    setText('aiInsightText', dashboard.ai_insight || profile.generated_insights?.[0]?.text || '');
    renderActivity(recent_activity);

    setText('metricDatasets', String(metrics.datasets));
    setText('metricInsights', String(metrics.insights));
    setText('metricReports', String(metrics.reports));

    document.getElementById('newAnalysisBtn')?.addEventListener('click', () => {
      window.location.href = `/analysis.html?dataset=${activeId}`;
    });

    document.getElementById('viewAnalysisBtn')?.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = `/analysis.html?dataset=${activeId}`;
    });
  } catch (err) {
    if (errorBanner) {
      errorBanner.textContent = err.message;
      errorBanner.classList.remove('hidden');
    }
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
});

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function renderDatasetMeta(profile, dataset) {
  const el = document.getElementById('datasetMeta');
  if (!el) return;
  el.classList.remove('hidden');
  el.innerHTML = `
    <div class="grid md:grid-cols-2 gap-4">
      <div><span class="text-on-surface-variant">Numeric columns:</span> <span class="text-on-surface">${escapeHtml(profile.numeric_columns.join(', ') || 'none')}</span></div>
      <div><span class="text-on-surface-variant">Categorical columns:</span> <span class="text-on-surface">${escapeHtml(profile.categorical_columns.join(', ') || 'none')}</span></div>
      <div><span class="text-on-surface-variant">Missing values:</span> <span class="text-on-surface">${profile.missing_values_total}</span></div>
      <div><span class="text-on-surface-variant">File size:</span> <span class="text-on-surface">${dataset.file_size_mb != null ? `${dataset.file_size_mb} MB` : '—'}</span></div>
    </div>`;
}

function renderKpiCards(kpis = [], trend = []) {
  const slots = [
    { label: 'kpi1Label', value: 'kpi1Value', sub: 'kpi1Sub', spark: 'kpi1Spark' },
    { label: 'kpi2Label', value: 'kpi2Value', sub: 'kpi2Sub', spark: 'kpi2Spark' },
    { label: 'kpi3Label', value: 'kpi3Value', sub: 'kpi3Sub', spark: 'kpi3Spark' },
  ];

  slots.forEach((slot, i) => {
    const kpi = kpis[i];
    if (!kpi) {
      setText(slot.label, '—');
      setText(slot.value, '—');
      setText(slot.sub, '—');
      return;
    }
    setText(slot.label, kpi.label);
    setText(slot.value, kpi.value);
    setText(slot.sub, kpi.sublabel);
    if (i === 0 && trend?.length) renderSparkline(document.getElementById(slot.spark), trend);
  });
}

function renderSegments(segments = [], categoryColumn) {
  const container = document.getElementById('segmentBars');
  const title = document.getElementById('segmentTitle');
  if (title) {
    title.textContent = categoryColumn ? `Distribution · ${categoryColumn}` : 'Category Distribution';
  }
  if (!container) return;

  if (!segments.length) {
    container.innerHTML = '<p class="text-sm text-on-surface-variant">No categorical column available for distribution.</p>';
    return;
  }

  container.innerHTML = segments
    .map(
      (s) => `
    <div class="group">
      <div class="flex justify-between text-xs font-bold uppercase tracking-wider mb-2">
        <span>${escapeHtml(s.name)}</span>
        <span>${s.percent}% (${s.count})</span>
      </div>
      <div class="h-2 bg-surface-container rounded-full overflow-hidden">
        <div class="h-full bg-gradient-to-r from-primary-container to-primary" style="width:${s.percent}%"></div>
      </div>
    </div>`
    )
    .join('');
}

function renderTrendChart(trend, columnName) {
  const bars = document.getElementById('trendChartBars');
  const labels = document.getElementById('trendChartLabels');
  const title = document.querySelector('[data-chart-title]');

  if (title) title.textContent = columnName ? `Trend · ${columnName}` : 'Trend Analysis';

  if (!trend?.length) {
    if (bars) bars.innerHTML = '<p class="text-sm text-on-surface-variant p-4">Upload data with numeric columns to see trends.</p>';
    if (labels) labels.innerHTML = '';
    return;
  }

  renderBarChart(bars, trend.map((t) => t.label), trend.map((t) => t.value), { title: title?.textContent });
  renderTrendLabels(labels, trend);
}

function renderStreams(records = []) {
  const tbody = document.getElementById('streamsTable');
  if (!tbody) return;

  if (!records.length) {
    tbody.innerHTML =
      '<tr><td colspan="4" class="py-6 px-4 text-sm text-on-surface-variant">No records to display.</td></tr>';
    return;
  }

  tbody.innerHTML = records
    .map((s) => {
      const statusClass =
        s.status === 'Anomaly' ? 'bg-error-container/20 text-error' : 'bg-primary/10 text-primary';
      return `
      <tr class="bg-surface-container hover:bg-surface-container-high transition-colors">
        <td class="py-4 px-4 rounded-l-lg font-headline font-bold">${escapeHtml(s.id)}</td>
        <td class="py-4 px-4 text-on-surface-variant">${escapeHtml(s.label)}</td>
        <td class="py-4 px-4"><span class="${statusClass} text-[10px] px-2 py-0.5 rounded font-bold uppercase">${escapeHtml(s.status)}</span></td>
        <td class="py-4 px-4 text-right rounded-r-lg font-bold">${escapeHtml(s.metric)}</td>
      </tr>
      <tr class="h-3"></tr>`;
    })
    .join('');
}

function renderPreview(containerId, preview) {
  const wrap = document.getElementById(containerId);
  if (!wrap) return;
  if (!preview?.length) {
    wrap.innerHTML = '<p class="text-sm text-on-surface-variant">No preview rows.</p>';
    return;
  }
  const cols = Object.keys(preview[0]);
  wrap.innerHTML = `
    <table class="w-full text-left text-xs">
      <thead><tr class="text-on-surface-variant uppercase tracking-wider">${cols.map((c) => `<th class="p-2">${escapeHtml(c)}</th>`).join('')}</tr></thead>
      <tbody>${preview.map((row) => `<tr class="border-t border-white/5">${cols.map((c) => `<td class="p-2">${escapeHtml(row[c])}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>`;
}

function renderActivity(activity = []) {
  const el = document.getElementById('recentActivity');
  if (!el) return;
  if (!activity.length) {
    el.innerHTML = '<li class="text-xs text-on-surface-variant p-3">No recent activity.</li>';
    return;
  }
  el.innerHTML = activity
    .slice(0, 5)
    .map(
      (a) =>
        `<li class="text-xs text-on-surface-variant p-2">${escapeHtml(a.action)} · ${formatDate(a.timestamp)}</li>`
    )
    .join('');
}
