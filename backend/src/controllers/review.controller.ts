import { Response, NextFunction } from 'express';
import { Review } from '../models/Review';
import { Product } from '../models/Product';
import { AuthRequest } from '../types';
import { success, AppError } from '../utils/response';

export async function getProductReviews(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const reviews = await Review.find({ product: req.params.productId as string })
      .populate('user', 'name avatar')
      .sort('-createdAt');
    success(res, reviews);
  } catch (err) {
    next(err);
  }
}

export async function createReview(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const productId = req.params.productId as string;
    const { rating, title, body } = req.body;

    const existing = await Review.findOne({ product: productId, user: req.user!._id });
    if (existing) throw new AppError('You already reviewed this product', 409);

    const review = await Review.create({
      product: productId,
      user: req.user!._id,
      rating,
      title,
      body,
    });

    const reviews = await Review.find({ product: productId });
    const avg = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    await Product.findByIdAndUpdate(productId, { 'ratings.average': avg, 'ratings.count': reviews.length });

    success(res, review, 201);
  } catch (err) {
    next(err);
  }
}

export async function deleteReview(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) throw new AppError('Review not found', 404);

    const isOwner = review.user.toString() === req.user!._id.toString();
    if (!isOwner && req.user!.role !== 'admin') throw new AppError('Not authorized', 403);

    await Review.findByIdAndDelete(req.params.id);
    success(res, { message: 'Review removed' });
  } catch (err) {
    next(err);
  }
}
