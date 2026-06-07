import express from 'express';
import { registerUser, loginUser, getMe } from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { registerRules, loginRules } from '../validators/authValidators.js';

const router = express.Router();

router.post('/register', validate(registerRules), registerUser);
router.post('/login', validate(loginRules), loginUser);
router.get('/me', protect, getMe);

export default router;
