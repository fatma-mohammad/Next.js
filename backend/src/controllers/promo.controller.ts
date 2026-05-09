import { Request, Response, NextFunction } from 'express';
import { PromoCode } from '../models/PromoCode';
import { AuthRequest } from '../types';
import { success, AppError } from '../utils/response';

export async function validatePromo(req: Request, res: Response, next: NextFunction) {
  try {
    const { code, subtotal } = req.body;
    const promo = await PromoCode.findOne({ code: code.toUpperCase(), isActive: true });

    if (!promo) throw new AppError('Invalid promo code', 400);
    if (promo.expiresAt && promo.expiresAt < new Date()) throw new AppError('Promo code expired', 400);
    if (promo.usageLimit && promo.usedCount >= promo.usageLimit) throw new AppError('Promo code limit reached', 400);
    if (promo.minOrder && subtotal < promo.minOrder) throw new AppError(`Minimum order is $${promo.minOrder}`, 400);

    let discount = promo.type === 'percentage' ? (subtotal * promo.value) / 100 : promo.value;
    if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);

    success(res, { discount, code: promo.code, type: promo.type, value: promo.value });
  } catch (err) {
    next(err);
  }
}

export async function listPromoCodes(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const promos = await PromoCode.find().sort('-createdAt');
    success(res, promos);
  } catch (err) {
    next(err);
  }
}

export async function createPromoCode(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const promo = await PromoCode.create(req.body);
    success(res, promo, 201);
  } catch (err) {
    next(err);
  }
}

export async function updatePromoCode(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const promo = await PromoCode.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!promo) throw new AppError('Promo code not found', 404);
    success(res, promo);
  } catch (err) {
    next(err);
  }
}
