import { Request, Response, NextFunction } from 'express';
import Stripe from 'stripe';
import { Order } from '../models/Order';
import { Cart } from '../models/Cart';
import { Product } from '../models/Product';
import { PromoCode } from '../models/PromoCode';
import { User } from '../models/User';
import { AuthRequest } from '../types';
import { success, paginate, AppError } from '../utils/response';
import { sendEmail, orderConfirmationTemplate, orderStatusTemplate } from '../services/email.service';
import { createPayPalOrder, capturePayPalOrder } from '../services/paypal.service';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder', {
  apiVersion: '2026-04-22.dahlia',
});

async function buildOrderItems(items: any[]) {
  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const productId = item.product?._id || item.product;
    const product = await Product.findById(productId);
    if (!product || !product.isActive) throw new AppError(`Product no longer available`, 400);
    if (product.stock < item.quantity) throw new AppError(`Insufficient stock for ${product.name}`, 400);

    orderItems.push({
      product: product._id,
      name: product.name,
      image: product.images[0] || '',
      price: product.price,
      quantity: item.quantity,
      seller: product.seller,
    });
    subtotal += product.price * item.quantity;
  }
  return { orderItems, subtotal };
}

export async function createOrder(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { shippingAddress, paymentMethod, promoCode, notes, guestEmail, cartItems } = req.body;

    // Get cart items
    let items = cartItems;
    if (!items || items.length === 0) {
      const filter = req.user ? { user: req.user._id } : { sessionId: req.headers['x-session-id'] };
      const cart = await Cart.findOne(filter).populate('items.product');
      if (!cart || cart.items.length === 0) throw new AppError('Cart is empty', 400);
      items = cart.items;
    }

    const { orderItems, subtotal } = await buildOrderItems(items);

    // Promo code
    let discount = 0;
    if (promoCode) {
      const promo = await PromoCode.findOne({ code: promoCode.toUpperCase(), isActive: true });
      if (!promo) throw new AppError('Invalid promo code', 400);
      if (promo.expiresAt && promo.expiresAt < new Date()) throw new AppError('Promo code expired', 400);
      if (promo.usageLimit && promo.usedCount >= promo.usageLimit) throw new AppError('Promo code limit reached', 400);
      if (promo.minOrder && subtotal < promo.minOrder) throw new AppError(`Minimum order is $${promo.minOrder}`, 400);

      discount = promo.type === 'percentage' ? (subtotal * promo.value) / 100 : promo.value;
      if (promo.maxDiscount) discount = Math.min(discount, promo.maxDiscount);
      await PromoCode.findByIdAndUpdate(promo._id, { $inc: { usedCount: 1 } });
    }

    const shippingCost = subtotal >= 100 ? 0 : 9.99;
    const tax = subtotal * 0.1;
    const total = subtotal + shippingCost + tax - discount;

    // Wallet payment check
    if (paymentMethod === 'wallet') {
      if (!req.user) throw new AppError('Login required for wallet payment', 401);
      const user = await User.findById(req.user._id);
      if (!user || user.walletBalance < total) throw new AppError('Insufficient wallet balance', 400);
    }

    const order = await Order.create({
      user: req.user?._id,
      guestEmail: guestEmail || req.user?.email,
      items: orderItems,
      shippingAddress,
      subtotal,
      shippingCost,
      tax,
      discount,
      total,
      paymentMethod,
      promoCode,
      notes,
      statusHistory: [{ status: 'pending', timestamp: new Date() }],
      estimatedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });

    // Deduct stock
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, { $inc: { stock: -item.quantity } });
    }

    // Update seller earnings
    for (const item of orderItems) {
      await User.findByIdAndUpdate(item.seller, {
        $inc: {
          'sellerProfile.totalEarnings': item.price * item.quantity * 0.9,
          'sellerProfile.pendingPayout': item.price * item.quantity * 0.9,
        },
      });
    }

    // Clear cart
    if (req.user) {
      await Cart.findOneAndUpdate({ user: req.user._id }, { items: [] });
    }

    let clientSecret;
    let paypalApprovalUrl;

    if (paymentMethod === 'stripe') {
      // Get or create Stripe customer
      let stripeCustomerId = req.user?.stripeCustomerId;
      if (req.user && !stripeCustomerId) {
        const customer = await stripe.customers.create({
          email: req.user.email,
          name: req.user.name,
        });
        stripeCustomerId = customer.id;
        await User.findByIdAndUpdate(req.user._id, { stripeCustomerId });
      }

      const intent = await stripe.paymentIntents.create({
        amount: Math.round(total * 100),
        currency: 'usd',
        ...(stripeCustomerId ? { customer: stripeCustomerId } : {}),
        metadata: { orderId: order._id.toString() },
      });
      await Order.findByIdAndUpdate(order._id, { stripePaymentIntentId: intent.id });
      clientSecret = intent.client_secret;

    } else if (paymentMethod === 'paypal') {
      const paypalOrder = await createPayPalOrder(total);
      await Order.findByIdAndUpdate(order._id, { paypalOrderId: paypalOrder.id });
      paypalApprovalUrl = paypalOrder.links?.find((l: any) => l.rel === 'approve')?.href;

    } else if (paymentMethod === 'wallet') {
      await User.findByIdAndUpdate(req.user!._id, { $inc: { walletBalance: -total } });
      await Order.findByIdAndUpdate(order._id, {
        paymentStatus: 'paid',
        status: 'confirmed',
        $push: { statusHistory: { status: 'confirmed', timestamp: new Date(), note: 'Paid via wallet' } },
      });

    } else if (paymentMethod === 'cod') {
      await Order.findByIdAndUpdate(order._id, {
        status: 'confirmed',
        $push: { statusHistory: { status: 'confirmed', timestamp: new Date(), note: 'Cash on delivery' } },
      });
    }

    // Send confirmation email
    const emailTo = guestEmail || req.user?.email;
    if (emailTo) {
      sendEmail({
        to: emailTo,
        subject: `Order ${order.orderNumber} Confirmed`,
        html: orderConfirmationTemplate(
          order.orderNumber,
          orderItems.map((i) => ({ name: i.name, quantity: i.quantity, price: i.price })),
          total
        ),
      }).catch(console.error);
    }

    success(res, { order, clientSecret, paypalApprovalUrl }, 201);
  } catch (err) {
    next(err);
  }
}

export async function capturePaypal(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { paypalOrderId } = req.body;
    const order = await Order.findOne({ paypalOrderId });
    if (!order) throw new AppError('Order not found', 404);

    const capture = await capturePayPalOrder(paypalOrderId);
    if (capture.status === 'COMPLETED') {
      order.paymentStatus = 'paid';
      order.status = 'confirmed';
      order.statusHistory.push({ status: 'confirmed', timestamp: new Date(), note: 'PayPal payment captured' });
      await order.save();
    }

    success(res, { order, capture });
  } catch (err) {
    next(err);
  }
}

export async function getUserOrders(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 10;
    const [orders, total] = await Promise.all([
      Order.find({ user: req.user!._id }).sort('-createdAt').skip((page - 1) * limit).limit(limit),
      Order.countDocuments({ user: req.user!._id }),
    ]);
    paginate(res, orders, page, limit, total);
  } catch (err) {
    next(err);
  }
}

export async function getOrder(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const order = await Order.findById(req.params.id).populate('items.product', 'name images slug');
    if (!order) throw new AppError('Order not found', 404);

    const isOwner = req.user && order.user?.toString() === req.user._id.toString();
    const isAdmin = req.user?.role === 'admin';
    if (!isOwner && !isAdmin) throw new AppError('Not authorized', 403);

    success(res, order);
  } catch (err) {
    next(err);
  }
}

export async function updateOrderStatus(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { status, note } = req.body;
    const order = await Order.findById(req.params.id).populate('user', 'name email');
    if (!order) throw new AppError('Order not found', 404);

    order.status = status;
    order.statusHistory.push({ status, timestamp: new Date(), note });
    await order.save();

    // Send status update email
    const emailTo = (order.user as any)?.email || order.guestEmail;
    const customerName = (order.user as any)?.name || 'Customer';
    if (emailTo) {
      sendEmail({
        to: emailTo,
        subject: `Order ${order.orderNumber} Update`,
        html: orderStatusTemplate(order.orderNumber, status, customerName),
      }).catch(console.error);
    }

    success(res, order);
  } catch (err) {
    next(err);
  }
}

export async function getAllOrders(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = 20;
    const status = req.query.status as string;
    const filter: Record<string, unknown> = {};
    if (status) filter.status = status;

    const [orders, total] = await Promise.all([
      Order.find(filter).populate('user', 'name email').sort('-createdAt').skip((page - 1) * limit).limit(limit),
      Order.countDocuments(filter),
    ]);
    paginate(res, orders, page, limit, total);
  } catch (err) {
    next(err);
  }
}

export async function stripeWebhook(req: Request, res: Response) {
  try {
    const sig = req.headers['stripe-signature'] as string;
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET || 'whsec_placeholder'
    );

    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object as any;
      await Order.findOneAndUpdate(
        { stripePaymentIntentId: intent.id },
        {
          paymentStatus: 'paid',
          status: 'confirmed',
          $push: { statusHistory: { status: 'confirmed', timestamp: new Date() } },
        }
      );
    }
    res.json({ received: true });
  } catch (err: any) {
    res.status(400).json({ error: err.message });
  }
}
