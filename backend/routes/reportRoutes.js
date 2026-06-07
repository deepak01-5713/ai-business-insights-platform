import express from 'express';
import { generateReport, getReports } from '../controllers/reportController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { generateReportRules } from '../validators/reportValidators.js';

const router = express.Router();

router.get('/', protect, getReports);
router.post('/generate', protect, validate(generateReportRules), generateReport);

export default router;
