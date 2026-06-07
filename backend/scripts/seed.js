/**
 * Seeds a demo user and sample dataset for local testing.
 * Usage: npm run seed
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import csvParser from 'csv-parser';
import dotenv from 'dotenv';

import User from '../models/User.js';
import Dataset from '../models/Dataset.js';
import Insight from '../models/Insight.js';
import Report from '../models/Report.js';
import ActivityLog from '../models/ActivityLog.js';
import { profileDataset } from '../services/dataProfilingService.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_business_insights';
const DEMO_EMAIL = (process.env.SEED_EMAIL || 'demo@architect.ai').toLowerCase();
const DEMO_PASSWORD = process.env.SEED_PASSWORD || 'demo12345';
const DEMO_NAME = 'Demo Analyst';

async function parseCsv(filePath) {
  return new Promise((resolve, reject) => {
    const rows = [];
    fs.createReadStream(filePath)
      .pipe(csvParser())
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', reject);
  });
}

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    await Promise.all([
      Dataset.deleteMany({ user_id: existing._id }),
      Insight.deleteMany({ user_id: existing._id }),
      Report.deleteMany({ user_id: existing._id }),
      ActivityLog.deleteMany({ user_id: existing._id }),
    ]);
    await User.deleteOne({ _id: existing._id });
  }

  const user = await User.create({
    name: DEMO_NAME,
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });

  const csvPath = path.join(__dirname, '..', 'sample-data', 'sample.csv');
  const raw_data = await parseCsv(csvPath);
  const summary = profileDataset(raw_data, 'Q3 Sales Sample');

  const dataset = await Dataset.create({
    user_id: user._id,
    dataset_name: 'Q3 Sales Sample',
    file_url: csvPath,
    file_size_mb: 0.01,
    row_count: summary.row_count,
    column_count: summary.column_count,
    summary,
    raw_data,
  });

  const pick = summary.generated_insights[0];
  const insight = await Insight.create({
    user_id: user._id,
    dataset_id: dataset._id,
    insight_text: pick?.text || `Profiled ${raw_data.length} rows.`,
    insight_type: pick?.type === 'anomaly' ? 'anomaly' : 'trend',
  });

  await Report.create({
    user_id: user._id,
    dataset_id: dataset._id,
    report_summary: `Executive Summary for Q3 Sales Sample.\n1. [TREND] - ${insight.insight_text}`,
  });

  await ActivityLog.insertMany([
    { user_id: user._id, action: 'User Registered' },
    { user_id: user._id, action: `Uploaded dataset: ${dataset.dataset_name}` },
    { user_id: user._id, action: `Generated AI insight (ID: ${insight._id})` },
  ]);

  console.log('\nSeed complete:');
  console.log(`  Email:    ${DEMO_EMAIL}`);
  console.log(`  Password: ${DEMO_PASSWORD}`);
  console.log(`  Dataset:  ${dataset._id}`);
  console.log('\nLogin at http://localhost:5000/login.html\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
