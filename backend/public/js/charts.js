function renderBarChart(container, labels, values, options = {}) {
  if (!container) return;
  const max = Math.max(...values, 1);

  container.innerHTML = labels
    .map((label, i) => {
      const height = Math.max(4, Math.round((values[i] / max) * 100));
      return `
        <div class="flex-1 flex flex-col items-center gap-2 group min-w-0">
          <div class="w-full flex items-end justify-center h-40">
            <div
              class="w-full max-w-[48px] bg-gradient-to-t from-primary-container to-primary rounded-t-sm group-hover:brightness-110 transition-all"
              style="height: ${height}%"
              title="${escapeHtml(String(values[i]))}"
            ></div>
          </div>
          <span class="text-[9px] font-bold uppercase tracking-wider text-on-surface-variant truncate w-full text-center px-1" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
        </div>`;
    })
    .join('');

  if (options.title) {
    const titleEl = container.parentElement?.querySelector('[data-chart-title]');
    if (titleEl) titleEl.textContent = options.title;
  }
}

function renderSparkline(container, series) {
  if (!container || !series?.length) {
    if (container) container.innerHTML = '';
    return;
  }
  const max = Math.max(...series.map((s) => s.value), 1);
  container.innerHTML = series
    .map((point, i) => {
      const h = Math.max(8, Math.round((point.value / max) * 100));
      const isLast = i === series.length - 1;
      return `<div class="w-full bg-primary/${isLast ? '' : '20'} h-[${h}%] rounded-sm ${isLast ? 'bg-primary' : 'bg-primary/20'}" style="height: ${h}%"></div>`;
    })
    .join('');
}

function renderTrendLabels(container, series) {
  if (!container || !series?.length) return;
  container.innerHTML = series
    .map((s) => `<span>${escapeHtml(String(s.label).slice(0, 12))}</span>`)
    .join('');
}
