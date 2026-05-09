import { Response, NextFunction } from 'express';
import Stripe from 'stripe';
import { User } from '../models/User';
import { AuthRequest } from '../types';
import { success, AppError } from '../utils/response';
import { uploadToCloudinary } from '../services/upload.service';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2026-04-22.dahlia',
});

export async function updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { name, phone, addresses, sellerProfile } = req.body;
    const update: Record<string, unknown> = {};

    if (name) update.name = name;
    if (phone) update.phone = phone;
    if (addresses) update.addresses = addresses;
    if (sellerProfile && req.user!.role === 'seller') update.sellerProfile = { ...req.user!.sellerProfile, ...sellerProfile };

    if (req.file) {
      update.avatar = await uploadToCloudinary(req.file.buffer, 'avatars');
    }

    const user = await User.findByIdAndUpdate(req.user!._id, update, { new: true, runValidators: true });
    success(res, user);
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user!._id).select('+password');
    if (!user?.password) throw new AppError('No password set for this account', 400);

    const valid = await user.comparePassword(currentPassword);
    if (!valid) throw new AppError('Current password is incorrect', 400);

    user.password = newPassword;
    await user.save();
    success(res, { message: 'Password updated' });
  } catch (err) {
    next(err);
  }
}

export async function toggleWishlist(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { productId } = req.params;
    const user = await User.findById(req.user!._id);
    if (!user) throw new AppError('User not found', 404);

    const idx = user.wishlist.indexOf(productId);
    if (idx > -1) user.wishlist.splice(idx, 1);
    else user.wishlist.push(productId);

    await user.save();
    success(res, { wishlist: user.wishlist });
  } catch (err) {
    next(err);
  }
}

// Wallet
export async function getWallet(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.user!._id).select('walletBalance');
    success(res, { balance: user?.walletBalance || 0 });
  } catch (err) {
    next(err);
  }
}

export async function topUpWallet(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { amount } = req.body;
    if (!amount || amount <= 0) throw new AppError('Invalid amount', 400);

    // Create Stripe payment intent for wallet top-up
    let stripeCustomerId = req.user!.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({ email: req.user!.email, name: req.user!.name });
      stripeCustomerId = customer.id;
      await User.findByIdAndUpdate(req.user!._id, { stripeCustomerId });
    }

    const intent = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'usd',
      customer: stripeCustomerId,
      metadata: { type: 'wallet_topup', userId: req.user!._id.toString() },
    });

    success(res, { clientSecret: intent.client_secret });
  } catch (err) {
    next(err);
  }
}

export async function confirmWalletTopUp(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { paymentIntentId, amount } = req.body;
    const intent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (intent.status !== 'succeeded') throw new AppError('Payment not completed', 400);
    if (intent.metadata.userId !== req.user!._id.toString()) throw new AppError('Unauthorized', 403);

    const user = await User.findByIdAndUpdate(
      req.user!._id,
      { $inc: { walletBalance: amount } },
      { new: true }
    );
    success(res, { balance: user?.walletBalance });
  } catch (err) {
    next(err);
  }
}

// Saved cards
export async function getSavedCards(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.user!._id).select('+savedCards +stripeCustomerId');
    success(res, user?.savedCards || []);
  } catch (err) {
    next(err);
  }
}

export async function saveCard(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { paymentMethodId } = req.body;

    let stripeCustomerId = req.user!.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({ email: req.user!.email, name: req.user!.name });
      stripeCustomerId = customer.id;
      await User.findByIdAndUpdate(req.user!._id, { stripeCustomerId });
    }

    await stripe.paymentMethods.attach(paymentMethodId, { customer: stripeCustomerId });
    const pm = await stripe.paymentMethods.retrieve(paymentMethodId);

    const cardData = {
      stripePaymentMethodId: paymentMethodId,
      last4: pm.card?.last4 || '****',
      brand: pm.card?.brand || 'unknown',
      expMonth: pm.card?.exp_month || 0,
      expYear: pm.card?.exp_year || 0,
      isDefault: false,
    };

    const user = await User.findByIdAndUpdate(
      req.user!._id,
      { $push: { savedCards: cardData } },
      { new: true }
    ).select('+savedCards');

    success(res, user?.savedCards);
  } catch (err) {
    next(err);
  }
}

export async function removeCard(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { cardId } = req.params;
    const user = await User.findById(req.user!._id).select('+savedCards');
    if (!user) throw new AppError('User not found', 404);

    const card = user.savedCards.find((c) => c._id?.toString() === cardId);
    if (!card) throw new AppError('Card not found', 404);

    await stripe.paymentMethods.detach(card.stripePaymentMethodId).catch(() => {});
    await User.findByIdAndUpdate(req.user!._id, { $pull: { savedCards: { _id: cardId } } });
    success(res, { message: 'Card removed' });
  } catch (err) {
    next(err);
  }
}

// Admin
export async function listUsers(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 20;
    const search = req.query.search as string;
    const role = req.query.role as string;

    const filter: Record<string, unknown> = {};
    if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
    if (role) filter.role = role;

    const [users, total] = await Promise.all([
      User.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({ success: true, data: users, meta: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new AppError('User not found', 404);
    if (user._id.toString() === req.user!._id.toString()) throw new AppError('Cannot modify your own account', 400);

    user.isActive = !user.isActive;
    await user.save();
    success(res, { id: user._id, isActive: user.isActive });
  } catch (err) {
    next(err);
  }
}

export async function updateUserRole(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { role } = req.body;
    if (!['customer', 'seller', 'admin'].includes(role)) throw new AppError('Invalid role', 400);

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true });
    if (!user) throw new AppError('User not found', 404);
    success(res, user);
  } catch (err) {
    next(err);
  }
}

// Seller
export async function getSellerStats(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const sellerId = req.user!._id;
    const { Order } = await import('../models/Order');
    const { Product } = await import('../models/Product');

    const [totalProducts, orders] = await Promise.all([
      Product.countDocuments({ seller: sellerId, isActive: true }),
      Order.find({ 'items.seller': sellerId }).sort('-createdAt').limit(10),
    ]);

    const totalRevenue = orders.reduce((sum, o) => {
      const sellerItems = o.items.filter((i) => i.seller.toString() === sellerId.toString());
      return sum + sellerItems.reduce((s, i) => s + i.price * i.quantity * 0.9, 0);
    }, 0);

    const user = await User.findById(sellerId).select('sellerProfile');

    success(res, {
      totalProducts,
      totalRevenue,
      pendingPayout: user?.sellerProfile?.pendingPayout || 0,
      recentOrders: orders,
    });
  } catch (err) {
    next(err);
  }
}
