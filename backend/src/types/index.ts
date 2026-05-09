import { Request } from 'express';
import { Document, Types } from 'mongoose';

export type Role = 'customer' | 'seller' | 'admin';

export interface IAddress {
  _id?: string;
  label: string;
  street: string;
  city: string;
  state: string;
  country: string;
  zip: string;
  isDefault: boolean;
}

export interface ISavedCard {
  _id?: string;
  stripePaymentMethodId: string;
  last4: string;
  brand: string;
  expMonth: number;
  expYear: number;
  isDefault: boolean;
}

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  phone?: string;
  password?: string;
  googleId?: string;
  avatar?: string;
  role: Role;
  isActive: boolean;
  isEmailVerified: boolean;
  emailVerificationToken?: string;
  emailVerificationExpires?: Date;
  passwordResetToken?: string;
  passwordResetExpires?: Date;
  refreshTokens: string[];
  wishlist: any[];
  addresses: IAddress[];
  savedCards: ISavedCard[];
  stripeCustomerId?: string;
  walletBalance: number;
  sellerProfile?: {
    storeName?: string;
    description?: string;
    logo?: string;
    isApproved: boolean;
    totalEarnings: number;
    pendingPayout: number;
  };
  createdAt: Date;
  updatedAt: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

export interface AuthRequest extends Request {
  user?: IUser;
}

export interface JwtPayload {
  id: string;
  role: Role;
}

export interface PaginationQuery {
  page?: string;
  limit?: string;
  sort?: string;
  order?: string;
}

export interface ProductQuery extends PaginationQuery {
  category?: string;
  minPrice?: string;
  maxPrice?: string;
  search?: string;
  inStock?: string;
  seller?: string;
}
