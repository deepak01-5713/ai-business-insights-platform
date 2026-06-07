import { profileDataset, buildAnalysisTable } from './dataProfilingService.js';

export function getProfileForDataset(dataset) {
  if (dataset.summary && dataset.summary.row_count) {
    return dataset.summary;
  }
  const rows = dataset.raw_data || [];
  return profileDataset(rows, dataset.dataset_name);
}

export function buildDashboardPayload(dataset) {
  const profile = getProfileForDataset(dataset);
  const primaryInsight = profile.generated_insights?.[0]?.text || '';

  return {
    profile,
    dynamic_kpis: profile.dynamic_kpis,
    distribution: profile.distribution,
    trend: profile.primary_trend,
    preview: profile.preview,
    ai_insight: primaryInsight,
    record_sample: buildRecordSample(dataset.raw_data || [], profile),
  };
}

function buildRecordSample(rows, profile) {
  const numericCol = profile.numeric_columns[0];
  const labelCol =
    profile.categorical_columns[0] ||
    profile.columns.find((c) => c.type !== 'numeric')?.name ||
    profile.columns[0]?.name;

  return rows.slice(0, 8).map((row, index) => ({
    id: `ROW-${index + 1}`,
    label: labelCol ? String(row[labelCol] ?? `Row ${index + 1}`) : `Row ${index + 1}`,
    metric: numericCol ? String(row[numericCol] ?? '—') : '—',
    status: numericCol && profile.anomalies.some((a) => a.row_index === index + 1) ? 'Anomaly' : 'Normal',
  }));
}

export function buildAnalysisPayload(dataset) {
  const rows = dataset.raw_data || [];
  const profile = getProfileForDataset(dataset);
  const table = buildAnalysisTable(rows, 25);

  return {
    profile,
    table,
    trends: profile.trends,
    anomalies: profile.anomalies,
    charts: profile.charts,
    auto_insights: profile.generated_insights,
  };
}

export function insightsFromProfile(profile) {
  return (profile.generated_insights || []).map((item, index) => ({
    insight_type: item.type || 'summary',
    insight_text: item.text,
    _temp_id: index,
  }));
}
