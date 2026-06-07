import fs from 'fs';
import csvParser from 'csv-parser';
import Dataset from '../models/Dataset.js';
import ActivityLog from '../models/ActivityLog.js';
import asyncHandler from '../middleware/asyncHandler.js';
import { env } from '../config/env.js';
import { profileDataset } from '../services/dataProfilingService.js';

const parseCsvFile = (filePath) =>
  new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (data) => {
        if (results.length < env.maxCsvRows) {
          results.push(data);
        }
      })
      .on('end', () => resolve(results))
      .on('error', reject);
  });

export const uploadDataset = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('No file uploaded');
  }

  const dataset_name = req.body.dataset_name?.trim();
  const results = await parseCsvFile(req.file.path);

  if (!results.length) {
    fs.unlink(req.file.path, () => {});
    res.status(400);
    throw new Error('CSV file is empty or could not be parsed');
  }

  const summary = profileDataset(results, dataset_name);
  const fileSizeMb = Number((req.file.size / (1024 * 1024)).toFixed(2));
  const truncated = results.length >= env.maxCsvRows;

  const dataset = await Dataset.create({
    user_id: req.user._id,
    dataset_name,
    file_url: req.file.path,
    file_size_mb: fileSizeMb,
    row_count: summary.row_count,
    column_count: summary.column_count,
    summary,
    raw_data: results,
  });

  await ActivityLog.create({
    user_id: req.user._id,
    action: `Uploaded dataset: ${dataset_name}`,
  });

  res.status(201).json({
    success: true,
    message: truncated
      ? `Dataset uploaded (first ${env.maxCsvRows} rows stored)`
      : 'Dataset uploaded successfully',
    dataset_id: dataset._id,
    rowCount: summary.row_count,
    file_size_mb: fileSizeMb,
    truncated,
    summary,
  });
});

export const getDatasets = asyncHandler(async (req, res) => {
  const datasets = await Dataset.find({ user_id: req.user._id })
    .select('-raw_data')
    .sort({ uploaded_at: -1 });

  res.json({ success: true, data: datasets });
});

export const getDatasetById = asyncHandler(async (req, res) => {
  const dataset = await Dataset.findOne({
    _id: req.params.id,
    user_id: req.user._id,
  }).select('-raw_data');

  if (!dataset) {
    res.status(404);
    throw new Error('Dataset not found');
  }

  res.json({ success: true, data: dataset });
});

export const getDatasetSummary = asyncHandler(async (req, res) => {
  const dataset = await Dataset.findOne({
    _id: req.params.id,
    user_id: req.user._id,
  }).select('dataset_name uploaded_at row_count column_count file_size_mb summary');

  if (!dataset) {
    res.status(404);
    throw new Error('Dataset not found');
  }

  let summary = dataset.summary;
  if (!summary?.row_count) {
    const full = await Dataset.findById(dataset._id).select('raw_data dataset_name');
    summary = profileDataset(full?.raw_data || [], full?.dataset_name || dataset.dataset_name);
  }

  res.json({
    success: true,
    data: {
      _id: dataset._id,
      dataset_name: dataset.dataset_name,
      uploaded_at: dataset.uploaded_at,
      file_size_mb: dataset.file_size_mb,
      summary,
    },
  });
});

export const getDatasetPreview = asyncHandler(async (req, res) => {
  const dataset = await Dataset.findOne({
    _id: req.params.id,
    user_id: req.user._id,
  }).select('dataset_name raw_data row_count summary');

  if (!dataset) {
    res.status(404);
    throw new Error('Dataset not found');
  }

  const preview = dataset.summary?.preview || (dataset.raw_data || []).slice(0, 10);

  res.json({
    success: true,
    data: {
      _id: dataset._id,
      dataset_name: dataset.dataset_name,
      row_count: dataset.row_count || dataset.raw_data?.length || 0,
      preview,
    },
  });
});
