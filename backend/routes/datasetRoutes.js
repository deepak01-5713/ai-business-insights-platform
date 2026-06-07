import express from 'express';
import {
  uploadDataset,
  getDatasets,
  getDatasetById,
  getDatasetPreview,
  getDatasetSummary,
} from '../controllers/datasetController.js';
import { protect } from '../middleware/authMiddleware.js';
import { uploadCsv, handleUploadError } from '../middleware/uploadMiddleware.js';
import { validate } from '../middleware/validate.js';
import { uploadRules, datasetIdRules } from '../validators/datasetValidators.js';

const router = express.Router();

router.get('/', protect, getDatasets);

router.post(
  '/upload',
  protect,
  (req, res, next) => {
    uploadCsv(req, res, (err) => {
      if (err) return handleUploadError(err, req, res, next);
      next();
    });
  },
  validate(uploadRules),
  uploadDataset
);

router.get('/:id/summary', protect, validate(datasetIdRules), getDatasetSummary);
router.get('/:id/preview', protect, validate(datasetIdRules), getDatasetPreview);
router.get('/:id', protect, validate(datasetIdRules), getDatasetById);

export default router;
