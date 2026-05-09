import { Request, Response, NextFunction } from 'express';
import slugify from 'slugify';
import { Product } from '../models/Product';
import { AuthRequest, ProductQuery } from '../types';
import { success, paginate, AppError } from '../utils/response';
import { uploadToCloudinary } from '../services/upload.service';

function makeSlug(name: string) {
  return slugify(name, { lower: true, strict: true }) + '-' + Date.now().toString(36);
}

export async function listProducts(req: Request, res: Response, next: NextFunction) {
  try {
    const { page = '1', limit = '12', sort = 'createdAt', order = 'desc', category, minPrice, maxPrice, search, inStock, seller } = req.query as ProductQuery;

    const filter: Record<string, unknown> = { isActive: true };

    if (category) filter.category = category;
    if (seller) filter.seller = seller;
    if (inStock === 'true') filter.stock = { $gt: 0 };
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) (filter.price as Record<string, number>).$gte = Number(minPrice);
      if (maxPrice) (filter.price as Record<string, number>).$lte = Number(maxPrice);
    }
    if (search) filter.$text = { $search: search };

    const p = parseInt(page);
    const l = parseInt(limit);
    const sortObj: Record<string, 1 | -1> = { [sort]: order === 'asc' ? 1 : -1 };

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name slug')
        .populate('seller', 'name')
        .sort(sortObj)
        .skip((p - 1) * l)
        .limit(l),
      Product.countDocuments(filter),
    ]);

    paginate(res, products, p, l, total);
  } catch (err) {
    next(err);
  }
}

export async function getProduct(req: Request, res: Response, next: NextFunction) {
  try {
    const product = await Product.findOne({ slug: req.params.slug, isActive: true })
      .populate('category', 'name slug')
      .populate('seller', 'name avatar');

    if (!product) throw new AppError('Product not found', 404);
    success(res, product);
  } catch (err) {
    next(err);
  }
}

export async function createProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { name, description, price, comparePrice, category, stock, sku, tags, attributes } = req.body;

    const images: string[] = [];
    if (req.files && Array.isArray(req.files)) {
      for (const file of req.files as Express.Multer.File[]) {
        const url = await uploadToCloudinary(file.buffer, 'products');
        images.push(url);
      }
    }

    const product = await Product.create({
      name,
      slug: makeSlug(name),
      description,
      price: Number(price),
      comparePrice: comparePrice ? Number(comparePrice) : undefined,
      category,
      seller: req.user!._id,
      stock: Number(stock) || 0,
      sku,
      tags: tags ? JSON.parse(tags) : [],
      attributes: attributes ? JSON.parse(attributes) : {},
      images,
    });

    success(res, product, 201);
  } catch (err) {
    next(err);
  }
}

export async function updateProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new AppError('Product not found', 404);

    const isSeller = product.seller.toString() === req.user!._id.toString();
    const isAdmin = req.user!.role === 'admin';
    if (!isSeller && !isAdmin) throw new AppError('Not authorized', 403);

    const updates = { ...req.body };
    if (updates.name && updates.name !== product.name) {
      updates.slug = makeSlug(updates.name);
    }

    if (req.files && Array.isArray(req.files) && req.files.length > 0) {
      const newImages: string[] = [];
      for (const file of req.files as Express.Multer.File[]) {
        const url = await uploadToCloudinary(file.buffer, 'products');
        newImages.push(url);
      }
      updates.images = [...product.images, ...newImages];
    }

    const updated = await Product.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
    success(res, updated);
  } catch (err) {
    next(err);
  }
}

export async function deleteProduct(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) throw new AppError('Product not found', 404);

    const isSeller = product.seller.toString() === req.user!._id.toString();
    if (!isSeller && req.user!.role !== 'admin') throw new AppError('Not authorized', 403);

    // Soft delete
    await Product.findByIdAndUpdate(req.params.id, { isActive: false });
    success(res, { message: 'Product removed' });
  } catch (err) {
    next(err);
  }
}

export async function getFeatured(req: Request, res: Response, next: NextFunction) {
  try {
    const products = await Product.find({ isFeatured: true, isActive: true })
      .populate('category', 'name slug')
      .limit(8);
    success(res, products);
  } catch (err) {
    next(err);
  }
}
