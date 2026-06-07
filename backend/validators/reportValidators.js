import { body } from 'express-validator';

export const generateReportRules = [
  body('dataset_id').isMongoId().withMessage('Valid dataset ID is required'),
];
