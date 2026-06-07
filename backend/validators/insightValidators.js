import { body, query } from 'express-validator';

export const generateInsightRules = [
  body('dataset_id').isMongoId().withMessage('Valid dataset ID is required'),
];

export const listInsightRules = [
  query('dataset_id')
    .optional()
    .isMongoId()
    .withMessage('dataset_id must be a valid MongoDB ID'),
];
