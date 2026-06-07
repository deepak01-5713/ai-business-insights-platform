import { query } from 'express-validator';

export const datasetQueryRules = [
  query('dataset_id')
    .optional()
    .isMongoId()
    .withMessage('dataset_id must be a valid MongoDB ID'),
];
