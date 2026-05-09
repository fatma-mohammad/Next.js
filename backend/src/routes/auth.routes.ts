import { Router } from 'express';
import { body } from 'express-validator';
import {
  register, login, logout, refresh,
  googleCallback, getMe, verifyEmail,
  resendVerification, forgotPassword, resetPassword
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';

const router = Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Valid email required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  ],
  validate,
  register
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email required'),
    body('password').notEmpty().withMessage('Password required'),
  ],
  validate,
  login
);

router.post('/refresh', refresh);
router.post('/logout', authenticate, logout);
router.post('/google', googleCallback);
router.get('/me', authenticate, getMe);

router.get('/verify-email', verifyEmail);
router.post('/resend-verification', authenticate, resendVerification);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email required')],
  validate,
  forgotPassword
);

router.post(
  '/reset-password',
  [
    body('password').isLength({ min: 8 }).withMessage('Password min 8 chars'),
    body('token').notEmpty(),
    body('id').notEmpty(),
  ],
  validate,
  resetPassword
);

export default router;
