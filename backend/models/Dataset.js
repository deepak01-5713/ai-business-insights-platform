import mongoose from 'mongoose';

const datasetSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
    ref: 'User',
    index: true,
  },
  dataset_name: {
    type: String,
    required: true,
    trim: true,
  },
  file_url: {
    type: String,
  },
  file_size_mb: {
    type: Number,
  },
  row_count: {
    type: Number,
    default: 0,
  },
  column_count: {
    type: Number,
    default: 0,
  },
  summary: {
    type: mongoose.Schema.Types.Mixed,
    default: null,
  },
  raw_data: {
    type: Array,
  },
  uploaded_at: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

datasetSchema.index({ user_id: 1, uploaded_at: -1 });

const Dataset = mongoose.model('Dataset', datasetSchema);
export default Dataset;
