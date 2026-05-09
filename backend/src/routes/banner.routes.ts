import { Router } from 'express';
import { listBanners, createBanner, updateBanner, deleteBanner, reorderBanners } from '../controllers/banner.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { upload } from '../services/upload.service';

const router = Router();

router.get('/', listBanners);
router.post('/', authenticate, authorize('admin'), upload.single('image'), createBanner);
router.patch('/reorder', authenticate, authorize('admin'), reorderBanners);
router.patch('/:id', authenticate, authorize('admin'), upload.single('image'), updateBanner);
router.delete('/:id', authenticate, authorize('admin'), deleteBanner);

export default router;
