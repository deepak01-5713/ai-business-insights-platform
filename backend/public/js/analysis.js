document.addEventListener('DOMContentLoaded', async () => {
  if (!(await requireAuth())) return;
  bindNav();
  bindLogout();

  const params = new URLSearchParams(window.location.search);
  const datasetId = params.get('dataset');
  let activeDatasetId = datasetId;
  const emptyState = document.getElementById('analysisEmpty');

  setLoading(true, 'Analyzing dataset…');

  try {
    const analysis = await ArchitectAPI.getAnalysis(datasetId);

    if (!analysis.has_dataset) {
      if (emptyState) emptyState.classList.remove('hidden');
      setText('entryCount', analysis.message || 'No dataset available');
      return;
    }

    if (emptyState) emptyState.classList.add('hidden');

    activeDatasetId = String(analysis.dataset._id);
    const { profile, table, trends, anomalies, charts, auto_insights, insights } = analysis;

    setText('datasetTitle', analysis.dataset.dataset_name);
    setText('entryCount', `Showing ${table.rows.length} of ${profile.row_count} entries`);

    renderTable(table);
    renderCharts(charts);
    renderTrends(trends);
    renderAnomalies(anomalies);
    renderInsights([...(insights || []), ...mapAutoInsights(auto_insights)]);

    if (table.rows[0]) updateFocus(table.rows[0], profile);

    document.getElementById('generateReportBtn')?.addEventListener('click', async () => {
      try {
        setLoading(true, 'Generating report…');
        const report = await ArchitectAPI.generateReport(activeDatasetId);
        const summary = report.data?.report_summary || '';
        showToast('Report generated');
        alert(summary.slice(0, 1500) + (summary.length > 1500 ? '…' : ''));
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setLoading(false);
      }
    });

    document.getElementById('generateInsightBtn')?.addEventListener('click', async () => {
      try {
        setLoading(true, 'Saving insights…');
        const result = await ArchitectAPI.generateAllInsights(activeDatasetId);
        const refreshed = await ArchitectAPI.getAnalysis(activeDatasetId);
        renderInsights(refreshed.insights);
        showToast(`Saved ${result.count} insight(s)`);
      } catch (err) {
        showToast(err.message, true);
      } finally {
        setLoading(false);
      }
    });
  } catch (err) {
    setText('entryCount', err.message);
    showToast(err.message, true);
  } finally {
    setLoading(false);
  }
});

function mapAutoInsights(auto = []) {
  return auto.map((a) => ({
    insight_type: a.type,
    insight_text: a.text,
    _auto: true,
  }));
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function renderTable(table) {
  const head = document.getElementById('analysisTableHead');
  const body = document.getElementById('analysisTableBody');
  if (!head || !body) return;

  const cols = table.columns || [];
  head.innerHTML = `<tr class="bg-surface-container-high/50 text-[10px] uppercase tracking-[0.2em] text-outline font-bold">
    <th class="px-4 py-4">#</th>
    ${cols.map((c) => `<th class="px-4 py-4">${escapeHtml(c)}</th>`).join('')}
  </tr>`;

  if (!table.rows?.length) {
    body.innerHTML = `<tr><td colspan="${cols.length + 1}" class="px-6 py-8 text-sm text-on-surface-variant">No rows in dataset.</td></tr>`;
    return;
  }

  body.innerHTML = table.rows
    .map(
      (row, index) => `
    <tr class="group hover:bg-surface-container-high/30 transition-colors cursor-pointer ${index === 0 ? 'bg-surface-container-high/50 border-l-4 border-primary' : 'border-b border-white/5'}" data-row-index="${index}">
      <td class="px-4 py-4 text-outline-variant font-mono">${row._row}</td>
      ${cols.map((c) => `<td class="px-4 py-4">${escapeHtml(row[c])}</td>`).join('')}
    </tr>`
    )
    .join('');

  body.querySelectorAll('tr[data-row-index]').forEach((tr) => {
    tr.addEventListener('click', () => {
      const idx = Number(tr.dataset.rowIndex);
      updateFocus(table.rows[idx], null);
    });
  });
}

function updateFocus(row, profile) {
  const cols = Object.keys(row).filter((k) => k !== '_row');
  const labelCol = cols.find((c) => /name|title|product|item/i.test(c)) || cols[0];
  const numericCol = profile?.numeric_columns?.[0] || cols.find((c) => isNumeric(row[c]));

  setText('focusTitle', labelCol ? String(row[labelCol]) : `Row ${row._row}`);
  setText('focusSubtitle', cols.slice(0, 3).map((c) => `${c}: ${row[c]}`).join(' · '));
  setText('focusHealth', numericCol ? String(row[numericCol]) : '—');
  setText('focusMetric', numericCol || '—');
}

function isNumeric(val) {
  if (val === null || val === undefined || val === '') return false;
  return !Number.isNaN(Number(String(val).replace(/[$,%\s]/g, '')));
}

function renderCharts(charts = []) {
  const container = document.getElementById('analysisCharts');
  if (!container) return;

  if (!charts.length) {
    container.innerHTML =
      '<p class="text-sm text-on-surface-variant">Charts appear when numeric and categorical columns are detected.</p>';
    return;
  }

  container.innerHTML = charts
    .map(
      (chart, i) => `
    <div class="mb-6">
      <h4 class="text-sm font-headline font-bold mb-4">${escapeHtml(chart.title)}</h4>
      <div class="flex items-end gap-2 h-44" id="analysisChart_${i}"></div>
    </div>`
    )
    .join('');

  charts.forEach((chart, i) => {
    renderBarChart(document.getElementById(`analysisChart_${i}`), chart.labels, chart.values);
  });
}

function renderTrends(trends = []) {
  const el = document.getElementById('trendsList');
  if (!el) return;
  if (!trends.length) {
    el.innerHTML = '<p class="text-on-surface-variant">No trends detected.</p>';
    return;
  }
  el.innerHTML = trends
    .map(
      (t) => `
    <div class="p-2 bg-surface-container-high/40 rounded border-l-2 border-primary">
      <span class="text-primary font-bold">${escapeHtml(t.column)}</span> ${t.direction === 'up' ? '↑' : '↓'} ${Math.abs(t.change_percent)}%
      <p class="text-on-surface-variant mt-1">${escapeHtml(t.description)}</p>
    </div>`
    )
    .join('');
}

function renderAnomalies(anomalies = []) {
  const el = document.getElementById('anomaliesList');
  if (!el) return;
  if (!anomalies.length) {
    el.innerHTML = '<p class="text-on-surface-variant">No statistical outliers detected.</p>';
    return;
  }
  el.innerHTML = anomalies
    .map(
      (a) => `
    <div class="p-2 bg-error-container/10 rounded text-error">
      Row ${a.row_index}: <strong>${escapeHtml(a.column)}</strong> = ${escapeHtml(a.value)}
      <span class="block text-on-surface-variant text-[10px] mt-1">${escapeHtml(a.reason)}</span>
    </div>`
    )
    .join('');
}

function renderInsights(insights = []) {
  const container = document.getElementById('insightCards');
  if (!container) return;

  const stored = insights.filter((i) => !i._auto);
  const display = stored.length ? stored : insights;

  if (!display.length) {
    container.innerHTML = `
      <div class="bg-surface-container-high/40 p-5 rounded-lg border-l-2 border-primary">
        <p class="text-sm text-on-surface-variant">Insights are generated automatically from your CSV profile. Click "Save Insights to DB" to persist them.</p>
      </div>`;
    return;
  }

  container.innerHTML = display
    .map(
      (ins) => `
    <div class="bg-surface-container-high/40 p-5 rounded-lg border-l-2 border-primary">
      <p class="text-[10px] font-bold uppercase tracking-wider text-primary mb-2">${escapeHtml(ins.insight_type)}</p>
      <p class="text-sm text-on-surface leading-relaxed italic">"${escapeHtml(ins.insight_text)}"</p>
    </div>`
    )
    .join('');
}
