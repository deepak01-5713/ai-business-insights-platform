const NUMERIC_PATTERN = /^-?\d+(\.\d+)?$/;

export function isNumericValue(value) {
  if (value === null || value === undefined || value === '') return false;
  const normalized = String(value).replace(/[$,%\s]/g, '');
  return NUMERIC_PATTERN.test(normalized);
}

export function toNumber(value) {
  const n = Number(String(value).replace(/[$,%\s]/g, ''));
  return Number.isFinite(n) ? n : null;
}

function isEmpty(value) {
  return value === null || value === undefined || String(value).trim() === '';
}

function detectColumnType(rows, column) {
  const sample = rows.slice(0, Math.min(100, rows.length));
  let numeric = 0;
  let nonEmpty = 0;

  sample.forEach((row) => {
    if (!isEmpty(row[column])) {
      nonEmpty += 1;
      if (isNumericValue(row[column])) numeric += 1;
    }
  });

  if (!nonEmpty) return 'other';
  if (numeric / nonEmpty >= 0.8) return 'numeric';

  const unique = new Set(sample.map((r) => String(r[column]).trim()).filter(Boolean));
  if (unique.size <= Math.min(50, Math.max(2, Math.ceil(rows.length * 0.5)))) return 'categorical';
  return 'other';
}

function numericStats(rows, column) {
  const values = rows.map((r) => toNumber(r[column])).filter((n) => n !== null);
  if (!values.length) return null;

  const sum = values.reduce((a, b) => a + b, 0);
  const avg = sum / values.length;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

  return { sum, avg, min, max, median, count: values.length };
}

function detectAnomalies(rows, column) {
  const stats = numericStats(rows, column);
  if (!stats || stats.count < 4) return [];

  const values = rows
    .map((row, index) => ({ index, value: toNumber(row[column]) }))
    .filter((x) => x.value !== null);

  const sorted = values.map((v) => v.value).sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqr = q3 - q1;
  const lower = q1 - 1.5 * iqr;
  const upper = q3 + 1.5 * iqr;

  return values
    .filter((v) => v.value < lower || v.value > upper)
    .slice(0, 10)
    .map((v) => ({
      column,
      row_index: v.index + 1,
      value: v.value,
      reason: v.value > upper ? 'High outlier (above Q3 + 1.5×IQR)' : 'Low outlier (below Q1 − 1.5×IQR)',
    }));
}

function detectTrends(rows, numericColumns) {
  const trends = [];
  const dateColumn = Object.keys(rows[0] || {}).find((k) => /date|time|month|period|year/i.test(k));

  numericColumns.slice(0, 3).forEach((column) => {
    if (dateColumn) {
      const buckets = {};
      rows.forEach((row) => {
        const label = String(row[dateColumn]).slice(0, 20) || 'Unknown';
        const val = toNumber(row[column]);
        if (val !== null) buckets[label] = (buckets[label] || 0) + val;
      });
      const entries = Object.entries(buckets).slice(-8);
      if (entries.length >= 2) {
        const first = entries[0][1];
        const last = entries[entries.length - 1][1];
        const change = first !== 0 ? ((last - first) / Math.abs(first)) * 100 : 0;
        trends.push({
          column,
          direction: change >= 0 ? 'up' : 'down',
          change_percent: Number(change.toFixed(1)),
          description: `${column} ${change >= 0 ? 'increased' : 'decreased'} by ${Math.abs(change).toFixed(1)}% across ${entries.length} time buckets.`,
          series: entries.map(([label, value]) => ({ label, value })),
        });
        return;
      }
    }

    const values = rows.map((r) => toNumber(r[column])).filter((n) => n !== null);
    if (values.length < 4) return;

    const midpoint = Math.floor(values.length / 2);
    const firstHalf = values.slice(0, midpoint);
    const secondHalf = values.slice(midpoint);
    const avgFirst = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const avgSecond = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    const change = avgFirst !== 0 ? ((avgSecond - avgFirst) / Math.abs(avgFirst)) * 100 : 0;

    const chunk = Math.max(1, Math.floor(values.length / 6));
    const series = [];
    for (let i = 0; i < 6; i += 1) {
      const slice = values.slice(i * chunk, (i + 1) * chunk);
      series.push({
        label: `S${i + 1}`,
        value: slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length : 0,
      });
    }

    trends.push({
      column,
      direction: change >= 0 ? 'up' : 'down',
      change_percent: Number(change.toFixed(1)),
      description: `${column} ${change >= 0 ? 'rose' : 'fell'} ~${Math.abs(change).toFixed(1)}% (2nd half vs 1st half of rows).`,
      series,
    });
  });

  return trends;
}

function buildDistribution(rows, categoricalColumns) {
  const column = categoricalColumns[0];
  if (!column) return [];

  const counts = {};
  rows.forEach((row) => {
    const key = isEmpty(row[column]) ? '(missing)' : String(row[column]).trim();
    counts[key] = (counts[key] || 0) + 1;
  });

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({
      name,
      count,
      percent: total ? Math.round((count / total) * 100) : 0,
    }));
}

function buildDynamicKpis(rows, columns, numericColumns, missingTotal) {
  const namedMetrics = [
    { pattern: /revenue|sales|amount|price|income/i, kind: 'sum' },
    { pattern: /growth|change|delta|rate/i, kind: 'avg' },
    { pattern: /user|customer|client|account/i, kind: 'count' },
  ];

  const kpis = [];
  const used = new Set();

  namedMetrics.forEach(({ pattern, kind }) => {
    const col = numericColumns.find((c) => pattern.test(c) && !used.has(c));
    if (!col) return;
    used.add(col);
    const stats = numericStats(rows, col);
    if (!stats) return;

    let value;
    let sublabel;
    if (kind === 'sum') {
      value = formatNumber(stats.sum);
      sublabel = `Sum of ${col}`;
    } else if (kind === 'count') {
      value = formatNumber(stats.count);
      sublabel = `Non-empty ${col}`;
    } else {
      value = `${stats.avg.toFixed(1)}`;
      sublabel = `Avg ${col}`;
    }
    kpis.push({ label: col, value, sublabel, column: col });
  });

  const fallbacks = [
    { label: 'Total Rows', value: String(rows.length), sublabel: 'Records in dataset' },
    { label: 'Total Columns', value: String(columns.length), sublabel: 'Detected fields' },
    { label: 'Missing Values', value: String(missingTotal), sublabel: 'Empty cells' },
  ];

  fallbacks.forEach((fb) => {
    if (kpis.length < 3) kpis.push(fb);
  });

  numericColumns
    .filter((c) => !used.has(c))
    .slice(0, 3 - kpis.length)
    .forEach((col) => {
      if (kpis.length >= 3) return;
      const stats = numericStats(rows, col);
      if (!stats) return;
      kpis.push({
        label: col,
        value: formatNumber(stats.avg),
        sublabel: `Average ${col}`,
        column: col,
      });
    });

  return kpis.slice(0, 3);
}

function formatNumber(n) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2);
}

function buildChartSeries(rows, numericColumns, categoricalColumns) {
  const charts = [];

  numericColumns.slice(0, 2).forEach((column) => {
    const catCol = categoricalColumns[0];
    if (catCol) {
      const agg = {};
      rows.forEach((row) => {
        const cat = isEmpty(row[catCol]) ? '(missing)' : String(row[catCol]).trim();
        const val = toNumber(row[column]);
        if (val !== null) agg[cat] = (agg[cat] || 0) + val;
      });
      const entries = Object.entries(agg).sort((a, b) => b[1] - a[1]).slice(0, 8);
      if (entries.length) {
        charts.push({
          title: `${column} by ${catCol}`,
          type: 'bar',
          labels: entries.map(([l]) => l),
          values: entries.map(([, v]) => v),
        });
        return;
      }
    }

    const stats = numericStats(rows, column);
    if (stats) {
      charts.push({
        title: `${column} distribution`,
        type: 'bar',
        labels: ['Min', 'Median', 'Avg', 'Max'],
        values: [stats.min, stats.median, stats.avg, stats.max],
      });
    }
  });

  return charts;
}

export function profileDataset(rows, datasetName = 'Dataset') {
  if (!rows?.length) {
    return {
      dataset_name: datasetName,
      row_count: 0,
      column_count: 0,
      missing_values_total: 0,
      missing_by_column: {},
      columns: [],
      numeric_columns: [],
      categorical_columns: [],
      preview: [],
      dynamic_kpis: [],
      distribution: [],
      primary_trend: [],
      trends: [],
      anomalies: [],
      charts: [],
      generated_insights: [],
    };
  }

  const columns = Object.keys(rows[0]);
  const missing_by_column = {};
  let missing_values_total = 0;

  columns.forEach((col) => {
    const missing = rows.filter((r) => isEmpty(r[col])).length;
    missing_by_column[col] = missing;
    missing_values_total += missing;
  });

  const columnMeta = columns.map((name) => {
    const type = detectColumnType(rows, name);
    const stats = type === 'numeric' ? numericStats(rows, name) : null;
    return {
      name,
      type,
      missing: missing_by_column[name],
      stats,
    };
  });

  const numeric_columns = columnMeta.filter((c) => c.type === 'numeric').map((c) => c.name);
  const categorical_columns = columnMeta.filter((c) => c.type === 'categorical').map((c) => c.name);

  const trends = detectTrends(rows, numeric_columns);
  const anomalies = numeric_columns.flatMap((col) => detectAnomalies(rows, col));
  const distribution = buildDistribution(rows, categorical_columns);
  const dynamic_kpis = buildDynamicKpis(rows, columns, numeric_columns, missing_values_total);
  const charts = buildChartSeries(rows, numeric_columns, categorical_columns);
  const primary_trend = trends[0]?.series || [];

  const generated_insights = buildAutoInsights({
    datasetName,
    row_count: rows.length,
    column_count: columns.length,
    missing_values_total,
    numeric_columns,
    categorical_columns,
    trends,
    anomalies,
    distribution,
  });

  return {
    dataset_name: datasetName,
    row_count: rows.length,
    column_count: columns.length,
    missing_values_total,
    missing_by_column,
    columns: columnMeta,
    numeric_columns,
    categorical_columns,
    preview: rows.slice(0, 10),
    dynamic_kpis,
    distribution,
    primary_trend,
    trends,
    anomalies,
    charts,
    generated_insights,
  };
}

function buildAutoInsights(ctx) {
  const insights = [];
  const { datasetName, row_count, column_count, missing_values_total, trends, anomalies, distribution } = ctx;

  insights.push({
    type: 'summary',
    text: `"${datasetName}" contains ${row_count} rows and ${column_count} columns with ${missing_values_total} missing cell(s).`,
  });

  if (ctx.numeric_columns.length) {
    insights.push({
      type: 'schema',
      text: `Numeric fields: ${ctx.numeric_columns.join(', ')}.`,
    });
  }
  if (ctx.categorical_columns.length) {
    insights.push({
      type: 'schema',
      text: `Categorical fields: ${ctx.categorical_columns.join(', ')}.`,
    });
  }

  trends.slice(0, 2).forEach((t) => {
    insights.push({ type: 'trend', text: t.description });
  });

  if (anomalies.length) {
    insights.push({
      type: 'anomaly',
      text: `Detected ${anomalies.length} potential outlier(s), e.g. ${anomalies[0].column} row ${anomalies[0].row_index} = ${anomalies[0].value}.`,
    });
  }

  if (distribution.length) {
    const top = distribution[0];
    insights.push({
      type: 'distribution',
      text: `Top category in ${ctx.categorical_columns[0]}: "${top.name}" (${top.percent}% of rows).`,
    });
  }

  return insights;
}

export function buildAnalysisTable(rows, maxRows = 25) {
  if (!rows?.length) return { columns: [], rows: [] };
  const columns = Object.keys(rows[0]);
  return {
    columns,
    rows: rows.slice(0, maxRows).map((row, index) => ({
      _row: index + 1,
      ...row,
    })),
  };
}
