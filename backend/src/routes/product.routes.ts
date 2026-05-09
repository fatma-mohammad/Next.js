import { Router } from 'express';
import {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getFeatured,
} from '../controllers/product.controller';
import { authenticate, authorize, optionalAuth } from '../middleware/auth.middleware';
import { upload } from '../services/upload.service';

const router = Router();

router.get('/', listProducts);
router.get('/featured', getFeatured);
router.get('/:slug', getProduct);

router.post('/', authenticate, authorize('seller', 'admin'), upload.array('images', 8), createProduct);
router.patch('/:id', authenticate, authorize('seller', 'admin'), upload.array('images', 8), updateProduct);
router.delete('/:id', authenticate, authorize('seller', 'admin'), deleteProduct);

export default router;
