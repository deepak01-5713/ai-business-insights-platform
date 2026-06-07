import express from 'express';
import { generateInsight, generateAllInsights, getInsights } from '../controllers/insightController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { generateInsightRules, listInsightRules } from '../validators/insightValidators.js';

const router = express.Router();

router.get('/', protect, validate(listInsightRules), getInsights);
router.post('/generate', protect, validate(generateInsightRules), generateInsight);
router.post('/generate-all', protect, validate(generateInsightRules), generateAllInsights);

export default router;
