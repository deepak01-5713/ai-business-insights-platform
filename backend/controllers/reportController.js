import Report from '../models/Report.js';
import Insight from '../models/Insight.js';
import Dataset from '../models/Dataset.js';
import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { getProfileForDataset } from '../services/analyticsService.js';

export const generateReport = asyncHandler(async (req, res) => {
  const { dataset_id } = req.body;

  const dataset = await Dataset.findOne({ _id: dataset_id, user_id: req.user._id });
  if (!dataset) {
    res.status(404);
    throw new Error('Dataset not found');
  }

  const profile = getProfileForDataset(dataset);
  const insights = await Insight.find({ dataset_id, user_id: req.user._id }).lean();

  let summary = `Executive Summary — "${dataset.dataset_name}"\n`;
  summary += `Rows: ${profile.row_count} | Columns: ${profile.column_count} | Missing values: ${profile.missing_values_total}\n`;
  summary += `Numeric: ${profile.numeric_columns.join(', ') || 'none'}\n`;
  summary += `Categorical: ${profile.categorical_columns.join(', ') || 'none'}\n\n`;

  (profile.generated_insights || []).forEach((item, i) => {
    summary += `${i + 1}. [${String(item.type).toUpperCase()}] ${item.text}\n`;
  });

  if (insights.length) {
    summary += `\nStored insights (${insights.length}):\n`;
    insights.forEach((ins, index) => {
      summary += `${index + 1}. [${ins.insight_type.toUpperCase()}] ${ins.insight_text}\n`;
    });
  }

  if (profile.anomalies?.length) {
    summary += `\nAnomalies flagged: ${profile.anomalies.length}\n`;
    profile.anomalies.slice(0, 5).forEach((a) => {
      summary += ` - ${a.column} row ${a.row_index}: ${a.value} (${a.reason})\n`;
    });
  }

  const report = await Report.create({
    user_id: req.user._id,
    dataset_id,
    report_summary: summary,
  });

  await ActivityLog.create({
    user_id: req.user._id,
    action: 'Generated Report for dataset',
  });

  res.status(201).json({ success: true, data: report });
});

export const getReports = asyncHandler(async (req, res) => {
  const reports = await Report.find({ user_id: req.user._id })
    .populate('dataset_id', 'dataset_name')
    .sort({ generated_at: -1 })
    .lean();

  res.json({ success: true, data: reports });
});
