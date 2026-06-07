import express from 'express';
import { getDashboardAnalytics, getAnalysisData } from '../controllers/analyticsController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { datasetQueryRules } from '../validators/analyticsValidators.js';

const router = express.Router();

router.get('/dashboard', protect, validate(datasetQueryRules), getDashboardAnalytics);
router.get('/analysis', protect, validate(datasetQueryRules), getAnalysisData);

export default router;
