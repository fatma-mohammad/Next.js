import { Router } from 'express';
import {
  updateProfile, changePassword, toggleWishlist,
  listUsers, toggleUserStatus, updateUserRole,
  getWallet, topUpWallet, confirmWalletTopUp,
  getSavedCards, saveCard, removeCard,
  getSellerStats,
} from '../controllers/user.controller';
import { authenticate, authorize } from '../middleware/auth.middleware';
import { upload } from '../services/upload.service';

const router = Router();
router.use(authenticate);

// Profile
router.patch('/profile', upload.single('avatar'), updateProfile);
router.patch('/password', changePassword);

// Wishlist
router.post('/wishlist/:productId', toggleWishlist);
router.delete('/wishlist/:productId', toggleWishlist);

// Wallet
router.get('/wallet', getWallet);
router.post('/wallet/topup', topUpWallet);
router.post('/wallet/confirm', confirmWalletTopUp);

// Saved cards
router.get('/cards', getSavedCards);
router.post('/cards', saveCard);
router.delete('/cards/:cardId', removeCard);

// Seller
router.get('/seller/stats', authorize('seller', 'admin'), getSellerStats);

// Admin
router.get('/', authorize('admin'), listUsers);
router.patch('/:id/status', authorize('admin'), toggleUserStatus);
router.patch('/:id/role', authorize('admin'), updateUserRole);

export default router;
