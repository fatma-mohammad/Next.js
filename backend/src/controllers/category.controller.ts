import { Request, Response, NextFunction } from 'express';
import { Category } from '../models/Category';
import { AuthRequest } from '../types';
import { success, AppError } from '../utils/response';

function toSlug(name: string) {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/[^\w-]/g, '');
}

export async function listCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const categories = await Category.find({ isActive: true }).populate('parent', 'name slug');
    success(res, categories);
  } catch (err) {
    next(err);
  }
}

export async function createCategory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { name, description, parent } = req.body;
    const category = await Category.create({ name, slug: toSlug(name), description, parent: parent || null });
    success(res, category, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateCategory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const updates = { ...req.body };
    if (updates.name) updates.slug = toSlug(updates.name);

    const category = await Category.findByIdAndUpdate(req.params.id, updates, { new: true });
    if (!category) throw new AppError('Category not found', 404);
    success(res, category);
  } catch (err) {
    next(err);
  }
}

export async function deleteCategory(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    await Category.findByIdAndUpdate(req.params.id, { isActive: false });
    success(res, { message: 'Category removed' });
  } catch (err) {
    next(err);
  }
}
