import { Request, Response, NextFunction } from 'express';
import { Cart } from '../models/Cart';
import { Product } from '../models/Product';
import { AuthRequest } from '../types';
import { success, AppError } from '../utils/response';

function getCartFilter(req: AuthRequest) {
  return req.user ? { user: req.user._id } : { sessionId: req.headers['x-session-id'] as string };
}

export async function getCart(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const filter = getCartFilter(req);
    const cart = await Cart.findOne(filter).populate('items.product', 'name images price stock slug');
    success(res, cart || { items: [] });
  } catch (err) {
    next(err);
  }
}

export async function addToCart(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { productId, quantity = 1 } = req.body;

    const product = await Product.findById(productId);
    if (!product || !product.isActive) throw new AppError('Product not found', 404);
    if (product.stock < quantity) throw new AppError(`Only ${product.stock} items in stock`, 400);

    const filter = getCartFilter(req);
    let cart = await Cart.findOne(filter);

    if (!cart) {
      cart = new Cart({ ...filter, items: [] });
    }

    const existing = cart.items.find((i) => i.product.toString() === productId);
    if (existing) {
      const newQty = existing.quantity + quantity;
      if (product.stock < newQty) throw new AppError(`Only ${product.stock} items available`, 400);
      existing.quantity = newQty;
      existing.price = product.price;
    } else {
      cart.items.push({ product: productId, quantity, price: product.price });
    }

    await cart.save();
    await cart.populate('items.product', 'name images price stock slug');

    success(res, cart);
  } catch (err) {
    next(err);
  }
}

export async function updateCartItem(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { productId, quantity } = req.body;

    const filter = getCartFilter(req);
    const cart = await Cart.findOne(filter);
    if (!cart) throw new AppError('Cart not found', 404);

    if (quantity === 0) {
      cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    } else {
      const item = cart.items.find((i) => i.product.toString() === productId);
      if (!item) throw new AppError('Item not in cart', 404);

      const product = await Product.findById(productId);
      if (!product || product.stock < quantity) throw new AppError('Insufficient stock', 400);

      item.quantity = quantity;
    }

    await cart.save();
    await cart.populate('items.product', 'name images price stock slug');
    success(res, cart);
  } catch (err) {
    next(err);
  }
}

export async function removeFromCart(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { productId } = req.params;
    const filter = getCartFilter(req);
    const cart = await Cart.findOne(filter);

    if (!cart) throw new AppError('Cart not found', 404);

    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();

    success(res, cart);
  } catch (err) {
    next(err);
  }
}

export async function clearCart(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const filter = getCartFilter(req);
    await Cart.findOneAndUpdate(filter, { items: [] });
    success(res, { message: 'Cart cleared' });
  } catch (err) {
    next(err);
  }
}
