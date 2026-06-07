import { body, param } from 'express-validator';

export const uploadRules = [
  body('dataset_name').trim().notEmpty().withMessage('Dataset name is required').isLength({ max: 200 }),
];

export const datasetIdRules = [
  param('id').isMongoId().withMessage('Valid dataset ID is required'),
];
