import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadDir = path.join(__dirname, '..', 'uploads');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, uploadDir);
  },
  filename(req, file, cb) {
    cb(null, `dataset-${Date.now()}${path.extname(file.originalname)}`);
  },
});

function checkFileType(file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ext === '.csv') {
    return cb(null, true);
  }
  cb(new Error('Only CSV files are allowed'));
}

export const uploadCsv = multer({
  storage,
  limits: { fileSize: env.maxUploadMb * 1024 * 1024 },
  fileFilter(req, file, cb) {
    checkFileType(file, cb);
  },
}).single('dataset');

export const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    return next(err);
  }
  if (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
  next();
};
