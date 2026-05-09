import mongoose, { Schema } from 'mongoose';
import bcrypt from 'bcryptjs';
import { IUser } from '../types';

const addressSchema = new Schema({
  label: { type: String, default: 'Home' },
  street: String,
  city: String,
  state: String,
  country: String,
  zip: String,
  isDefault: { type: Boolean, default: false },
});

const savedCardSchema = new Schema({
  stripePaymentMethodId: String,
  last4: String,
  brand: String,
  expMonth: Number,
  expYear: Number,
  isDefault: { type: Boolean, default: false },
});

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: String,
    password: { type: String, select: false },
    googleId: String,
    avatar: String,
    role: { type: String, enum: ['customer', 'seller', 'admin'], default: 'customer' },
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },
    emailVerificationToken: { type: String, select: false },
    emailVerificationExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    refreshTokens: { type: [String], select: false, default: [] },
    wishlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
    addresses: [addressSchema],
    savedCards: { type: [savedCardSchema], select: false, default: [] },
    stripeCustomerId: { type: String, select: false },
    walletBalance: { type: Number, default: 0, min: 0 },
    sellerProfile: {
      storeName: String,
      description: String,
      logo: String,
      isApproved: { type: Boolean, default: false },
      totalEarnings: { type: Number, default: 0 },
      pendingPayout: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Mongoose 9 uses async middleware without next
userSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidate: string) {
  return bcrypt.compare(candidate, this.password);
};

export const User = mongoose.model<IUser>('User', userSchema);
