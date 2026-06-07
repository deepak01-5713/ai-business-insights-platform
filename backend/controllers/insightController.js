import Insight from '../models/Insight.js';
import Dataset from '../models/Dataset.js';
import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { getProfileForDataset } from '../services/analyticsService.js';

export const generateInsight = asyncHandler(async (req, res) => {
  const { dataset_id } = req.body;

  const dataset = await Dataset.findOne({ _id: dataset_id, user_id: req.user._id });
  if (!dataset) {
    res.status(404);
    throw new Error('Dataset not found');
  }

  const profile = getProfileForDataset(dataset);
  const candidates = profile.generated_insights || [];

  if (!candidates.length) {
    res.status(400);
    throw new Error('Not enough data to generate insights');
  }

  const pick = candidates[Math.floor(Math.random() * candidates.length)];
  const insightType = pick.type === 'anomaly' ? 'anomaly' : pick.type === 'trend' ? 'trend' : 'prediction';

  const insight = await Insight.create({
    user_id: req.user._id,
    dataset_id,
    insight_text: pick.text,
    insight_type: insightType,
  });

  await ActivityLog.create({
    user_id: req.user._id,
    action: `Generated AI insight (ID: ${insight._id})`,
  });

  res.status(201).json({ success: true, data: insight });
});

export const generateAllInsights = asyncHandler(async (req, res) => {
  const { dataset_id } = req.body;

  const dataset = await Dataset.findOne({ _id: dataset_id, user_id: req.user._id });
  if (!dataset) {
    res.status(404);
    throw new Error('Dataset not found');
  }

  const profile = getProfileForDataset(dataset);
  const created = [];

  for (const item of (profile.generated_insights || []).slice(0, 5)) {
    const insightType = item.type === 'anomaly' ? 'anomaly' : item.type === 'trend' ? 'trend' : 'prediction';
    const doc = await Insight.create({
      user_id: req.user._id,
      dataset_id,
      insight_text: item.text,
      insight_type: insightType,
    });
    created.push(doc);
  }

  await ActivityLog.create({
    user_id: req.user._id,
    action: `Generated ${created.length} data-driven insight(s)`,
  });

  res.status(201).json({ success: true, data: created, count: created.length });
});

export const getInsights = asyncHandler(async (req, res) => {
  const filter = { user_id: req.user._id };
  if (req.query.dataset_id) {
    filter.dataset_id = req.query.dataset_id;
  }

  const insights = await Insight.find(filter)
    .populate('dataset_id', 'dataset_name')
    .sort({ created_at: -1 })
    .lean();

  res.json({ success: true, data: insights });
});
