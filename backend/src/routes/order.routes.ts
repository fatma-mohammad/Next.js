import { Router } from 'express';
import express from 'express';
import {
  createOrder, getUserOrders, getOrder,
  updateOrderStatus, getAllOrders, stripeWebhook, capturePaypal
} from '../controllers/order.controller';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.middleware';

const router = Router();

router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);
router.post('/paypal/capture', authenticate, capturePaypal);

router.post('/', optionalAuth, createOrder);
router.get('/my', authenticate, getUserOrders);
router.get('/:id', authenticate, getOrder);

router.get('/', authenticate, authorize('admin'), getAllOrders);
router.patch('/:id/status', authenticate, authorize('admin', 'seller'), updateOrderStatus);

export default router;
