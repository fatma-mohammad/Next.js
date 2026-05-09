import { Request, Response, NextFunction } from 'express';
import { Banner } from '../models/Banner';
import { AuthRequest } from '../types';
import { success, AppError } from '../utils/response';
import { uploadToCloudinary } from '../services/upload.service';

export async function listBanners(req: Request, res: Response, next: NextFunction) {
  try {
    const position = req.query.position as string;
    const filter: Record<string, unknown> = { isActive: true };
    if (position) filter.position = position;

    const now = new Date();
    filter.$or = [
      { startDate: { $exists: false } },
      { startDate: { $lte: now } },
    ];

    const banners = await Banner.find(filter).sort('order');
    success(res, banners);
  } catch (err) {
    next(err);
  }
}

export async function createBanner(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { title, subtitle, link, buttonText, position, order, startDate, endDate } = req.body;
    if (!req.file) throw new AppError('Banner image is required', 400);

    const image = await uploadToCloudinary(req.file.buffer, 'banners');
    const banner = await Banner.create({
      title, subtitle, link, buttonText,
      position: position || 'hero',
      order: order || 0,
      image,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
    });
    success(res, banner, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateBanner(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const updates = { ...req.body };
    if (req.file) {
      updates.image = await uploadToCloudinary(req.file.buffer, 'banners');
    }
    const banner = await Banner.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!banner) throw new AppError('Banner not found', 404);
    success(res, banner);
  } catch (err) {
    next(err);
  }
}

export async function deleteBanner(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await Banner.findByIdAndDelete(req.params.id);
    success(res, { message: 'Banner deleted' });
  } catch (err) {
    next(err);
  }
}

export async function reorderBanners(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { items } = req.body as { items: { id: string; order: number }[] };
    await Promise.all(items.map(({ id, order }) => Banner.findByIdAndUpdate(id, { order })));
    success(res, { message: 'Banners reordered' });
  } catch (err) {
    next(err);
  }
}
