import { USER_ROLES, type UserRole } from '@focusly/shared';
import mongoose, { Schema, type Document } from 'mongoose';

export interface StoredRefreshToken {
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface UserDocument extends Document {
  email: string;
  passwordHash: string;
  displayName: string;
  roles: UserRole[];
  status: 'active' | 'suspended';
  emailVerified: boolean;
  locale: string;
  verificationTokenHash?: string | null;
  verificationTokenExpiresAt?: Date | null;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: Date | null;
  refreshTokens: StoredRefreshToken[];
  createdAt: Date;
  updatedAt: Date;
}

const refreshTokenSchema = new Schema<StoredRefreshToken>(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
);

const userSchema = new Schema<UserDocument>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    displayName: { type: String, required: true, trim: true },
    roles: {
      type: [String],
      enum: USER_ROLES,
      default: ['learner'],
    },
    status: {
      type: String,
      enum: ['active', 'suspended'],
      default: 'active',
    },
    emailVerified: { type: Boolean, default: false },
    locale: { type: String, default: 'en' },
    verificationTokenHash: { type: String, default: null },
    verificationTokenExpiresAt: { type: Date, default: null },
    resetTokenHash: { type: String, default: null },
    resetTokenExpiresAt: { type: Date, default: null },
    refreshTokens: { type: [refreshTokenSchema], default: [] },
  },
  { timestamps: true },
);

export const UserModel: mongoose.Model<UserDocument> =
  (mongoose.models.User as mongoose.Model<UserDocument> | undefined) ??
  mongoose.model<UserDocument>('User', userSchema, 'users');
