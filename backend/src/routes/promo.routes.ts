import { Router } from 'express';
import { validatePromo, listPromoCodes, createPromoCode, updatePromoCode } from '../controllers/promo.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';

const router = Router();

router.post('/validate', validatePromo);
router.get('/', authenticate, authorize('admin'), listPromoCodes);
router.post('/', authenticate, authorize('admin'), createPromoCode);
router.patch('/:id', authenticate, authorize('admin'), updatePromoCode);

export default router;
