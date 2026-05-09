import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { User } from '../models/User';
import { issueTokens, verifyRefreshToken } from '../utils/jwt';
import { success, AppError } from '../utils/response';
import { AuthRequest } from '../types';
import { sendEmail, emailVerificationTemplate, passwordResetTemplate } from '../services/email.service';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, email, password, phone, role } = req.body;

    const exists = await User.findOne({ email });
    if (exists) throw new AppError('Email already registered', 409);

    const allowedRoles = ['customer', 'seller'];
    const userRole = allowedRoles.includes(role) ? role : 'customer';

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(verificationToken).digest('hex');

    const user = await User.create({
      name,
      email,
      password,
      phone,
      role: userRole,
      emailVerificationToken: hashedToken,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    // Send verification email
    const verifyUrl = `${process.env.CLIENT_URL}/auth/verify-email?token=${verificationToken}&id=${user._id}`;
    sendEmail({
      to: email,
      subject: 'Verify your ShopHub account',
      html: emailVerificationTemplate(name, verifyUrl),
    }).catch(console.error);

    const tokens = issueTokens({ id: user._id.toString(), role: user.role });
    await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: tokens.refreshToken } });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    success(
      res,
      {
        user: { id: user._id, name: user.name, email: user.email, role: user.role, isEmailVerified: false },
        accessToken: tokens.accessToken,
        message: 'Account created! Please check your email to verify your account.',
      },
      201
    );
  } catch (err) {
    next(err);
  }
}

export async function verifyEmail(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, id } = req.query as { token: string; id: string };
    if (!token || !id) throw new AppError('Invalid verification link', 400);

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      _id: id,
      emailVerificationToken: hashedToken,
      emailVerificationExpires: { $gt: new Date() },
    }).select('+emailVerificationToken +emailVerificationExpires');

    if (!user) throw new AppError('Verification link is invalid or expired', 400);

    await User.findByIdAndUpdate(id, {
      isEmailVerified: true,
      $unset: { emailVerificationToken: 1, emailVerificationExpires: 1 },
    });

    success(res, { message: 'Email verified successfully' });
  } catch (err) {
    next(err);
  }
}

export async function resendVerification(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = req.user!;
    if (user.isEmailVerified) throw new AppError('Email already verified', 400);

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(verificationToken).digest('hex');

    await User.findByIdAndUpdate(user._id, {
      emailVerificationToken: hashedToken,
      emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    const verifyUrl = `${process.env.CLIENT_URL}/auth/verify-email?token=${verificationToken}&id=${user._id}`;
    await sendEmail({
      to: user.email,
      subject: 'Verify your ShopHub account',
      html: emailVerificationTemplate(user.name, verifyUrl),
    });

    success(res, { message: 'Verification email sent' });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password +refreshTokens');
    if (!user || !user.password) throw new AppError('Invalid credentials', 401);
    if (!user.isActive) throw new AppError('Account is disabled. Contact support.', 403);

    const valid = await user.comparePassword(password);
    if (!valid) throw new AppError('Invalid credentials', 401);

    const tokens = issueTokens({ id: user._id.toString(), role: user.role });
    const updatedTokens = [...user.refreshTokens.slice(-4), tokens.refreshToken];
    await User.findByIdAndUpdate(user._id, { refreshTokens: updatedTokens });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    success(res, {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        isEmailVerified: user.isEmailVerified,
        walletBalance: user.walletBalance,
      },
      accessToken: tokens.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.refreshToken || req.body.refreshToken;
    if (!token) throw new AppError('Refresh token required', 401);

    const payload = verifyRefreshToken(token);
    const user = await User.findById(payload.id).select('+refreshTokens');

    if (!user || !user.refreshTokens.includes(token)) {
      throw new AppError('Invalid refresh token', 401);
    }

    const tokens = issueTokens({ id: user._id.toString(), role: user.role });
    const updatedTokens = user.refreshTokens.filter((t) => t !== token);
    updatedTokens.push(tokens.refreshToken);

    await User.findByIdAndUpdate(user._id, { refreshTokens: updatedTokens });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    success(res, { accessToken: tokens.accessToken });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.refreshToken;
    if (req.user && token) {
      await User.findByIdAndUpdate(req.user._id, { $pull: { refreshTokens: token } });
    }
    res.clearCookie('refreshToken');
    success(res, { message: 'Logged out' });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    // Always return success to prevent email enumeration
    if (!user) {
      return success(res, { message: 'If that email exists, a reset link has been sent.' });
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    await User.findByIdAndUpdate(user._id, {
      passwordResetToken: hashedToken,
      passwordResetExpires: new Date(Date.now() + 60 * 60 * 1000),
    });

    const resetUrl = `${process.env.CLIENT_URL}/auth/reset-password?token=${resetToken}&id=${user._id}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your ShopHub password',
      html: passwordResetTemplate(user.name, resetUrl),
    });

    success(res, { message: 'If that email exists, a reset link has been sent.' });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
  try {
    const { token, id, password } = req.body;
    if (!token || !id || !password) throw new AppError('Invalid request', 400);

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      _id: id,
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: new Date() },
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) throw new AppError('Reset link is invalid or expired', 400);

    user.password = password;
    await User.findByIdAndUpdate(user._id, {
      password: user.password,
      $unset: { passwordResetToken: 1, passwordResetExpires: 1 },
      refreshTokens: [],
    });

    res.clearCookie('refreshToken');
    success(res, { message: 'Password reset successfully. Please log in.' });
  } catch (err) {
    next(err);
  }
}

export async function googleCallback(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const { googleId, name, email, avatar } = req.body;
    if (!googleId || !email) throw new AppError('Missing Google OAuth data', 400);

    let user = await User.findOne({ $or: [{ googleId }, { email }] });

    if (!user) {
      user = await User.create({
        name,
        email,
        googleId,
        avatar,
        role: 'customer',
        isEmailVerified: true,
      });
    } else if (!user.googleId) {
      await User.findByIdAndUpdate(user._id, { googleId, isEmailVerified: true });
    }

    const tokens = issueTokens({ id: user._id.toString(), role: user.role });
    await User.findByIdAndUpdate(user._id, { $push: { refreshTokens: tokens.refreshToken } });

    res.cookie('refreshToken', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    success(res, {
      user: { id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
      accessToken: tokens.accessToken,
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const user = await User.findById(req.user!._id)
      .populate('wishlist', 'name images price slug ratings')
      .select('+savedCards');
    success(res, user);
  } catch (err) {
    next(err);
  }
}
