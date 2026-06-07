import dotenv from 'dotenv';

dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ai_business_insights',
  jwtSecret:
    process.env.JWT_SECRET ||
    (isProduction ? null : 'dev-only-jwt-secret-change-in-production'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB) || 50,
  maxCsvRows: Number(process.env.MAX_CSV_ROWS) || 10000,
  clientOrigin: process.env.CLIENT_ORIGIN || '',
};

export function validateEnv() {
  const errors = [];

  if (!env.mongodbUri) {
    errors.push('MONGODB_URI is required');
  }
  if (!env.jwtSecret) {
    errors.push('JWT_SECRET is required (set in .env)');
  }
  if (isProduction && env.jwtSecret === 'dev-only-jwt-secret-change-in-production') {
    errors.push('JWT_SECRET must be changed for production');
  }

  if (errors.length) {
    console.error('Environment validation failed:\n', errors.map((e) => `  - ${e}`).join('\n'));
    process.exit(1);
  }
}
