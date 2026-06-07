import Dataset from '../models/Dataset.js';
import Insight from '../models/Insight.js';
import Report from '../models/Report.js';
import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { buildDashboardPayload, buildAnalysisPayload } from '../services/analyticsService.js';

async function resolveDataset(userId, datasetId) {
  if (datasetId) {
    return Dataset.findOne({ _id: datasetId, user_id: userId });
  }
  return Dataset.findOne({ user_id: userId }).sort({ uploaded_at: -1 });
}

export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const latestDataset = await resolveDataset(userId, req.query.dataset_id);

  const [datasetCount, insightCount, reportCount, recentActivity] = await Promise.all([
    Dataset.countDocuments({ user_id: userId }),
    Insight.countDocuments({ user_id: userId }),
    Report.countDocuments({ user_id: userId }),
    ActivityLog.find({ user_id: userId }).sort({ timestamp: -1 }).limit(10).lean(),
  ]);

  if (!latestDataset) {
    return res.json({
      success: true,
      has_dataset: false,
      metrics: { datasets: datasetCount, insights: insightCount, reports: reportCount },
      recent_activity: recentActivity,
      latest_dataset_id: null,
    });
  }

  const dashboard = buildDashboardPayload(latestDataset);

  res.json({
    success: true,
    has_dataset: true,
    dataset: {
      _id: latestDataset._id,
      dataset_name: latestDataset.dataset_name,
      uploaded_at: latestDataset.uploaded_at,
      file_size_mb: latestDataset.file_size_mb,
    },
    metrics: {
      datasets: datasetCount,
      insights: insightCount,
      reports: reportCount,
    },
    ...dashboard,
    recent_activity: recentActivity,
    latest_dataset_id: latestDataset._id,
  });
});

export const getAnalysisData = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const dataset = await resolveDataset(userId, req.query.dataset_id);

  if (!dataset) {
    return res.json({
      success: true,
      has_dataset: false,
      dataset: null,
      message: 'Upload a CSV dataset to begin analysis',
    });
  }

  const analysis = buildAnalysisPayload(dataset);

  const insights = await Insight.find({ dataset_id: dataset._id, user_id: userId })
    .sort({ created_at: -1 })
    .limit(10)
    .lean();

  res.json({
    success: true,
    has_dataset: true,
    dataset: {
      _id: dataset._id,
      dataset_name: dataset.dataset_name,
      row_count: dataset.row_count,
      uploaded_at: dataset.uploaded_at,
    },
    ...analysis,
    insights,
  });
});
