import type { UserRole } from '@focusly/shared';
import crypto from 'node:crypto';
import { UserModel, type StoredRefreshToken, type UserDocument } from './user.model.js';

export interface UserRecord {
  id: string;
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
}

export interface CreateUserInput {
  email: string;
  passwordHash: string;
  displayName: string;
  locale: string;
  roles: UserRole[];
  verificationTokenHash: string;
  verificationTokenExpiresAt: Date;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: string): Promise<UserRecord | null>;
  findByVerificationTokenHash(tokenHash: string): Promise<UserRecord | null>;
  findByResetTokenHash(tokenHash: string): Promise<UserRecord | null>;
  findByRefreshTokenHash(tokenHash: string): Promise<UserRecord | null>;
  create(input: CreateUserInput): Promise<UserRecord>;
  updateById(id: string, patch: Partial<Omit<UserRecord, 'id'>>): Promise<UserRecord | null>;
  deleteById(id: string): Promise<boolean>;
}

function toUserRecord(doc: UserDocument): UserRecord {
  return {
    id: String(doc._id),
    email: doc.email,
    passwordHash: doc.passwordHash,
    displayName: doc.displayName,
    roles: doc.roles,
    status: doc.status,
    emailVerified: doc.emailVerified,
    locale: doc.locale,
    verificationTokenHash: doc.verificationTokenHash,
    verificationTokenExpiresAt: doc.verificationTokenExpiresAt,
    resetTokenHash: doc.resetTokenHash,
    resetTokenExpiresAt: doc.resetTokenExpiresAt,
    refreshTokens: doc.refreshTokens,
  };
}

export class MongooseAuthRepository implements AuthRepository {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ email: email.trim().toLowerCase() });
    return doc ? toUserRecord(doc) : null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const doc = await UserModel.findById(id);
    return doc ? toUserRecord(doc) : null;
  }

  async findByVerificationTokenHash(tokenHash: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ verificationTokenHash: tokenHash });
    return doc ? toUserRecord(doc) : null;
  }

  async findByResetTokenHash(tokenHash: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ resetTokenHash: tokenHash });
    return doc ? toUserRecord(doc) : null;
  }

  async findByRefreshTokenHash(tokenHash: string): Promise<UserRecord | null> {
    const doc = await UserModel.findOne({ 'refreshTokens.tokenHash': tokenHash });
    return doc ? toUserRecord(doc) : null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const doc = await UserModel.create({
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      displayName: input.displayName,
      locale: input.locale,
      roles: input.roles,
      verificationTokenHash: input.verificationTokenHash,
      verificationTokenExpiresAt: input.verificationTokenExpiresAt,
    });
    return toUserRecord(doc);
  }

  async updateById(id: string, patch: Partial<Omit<UserRecord, 'id'>>): Promise<UserRecord | null> {
    const doc = await UserModel.findByIdAndUpdate(id, { $set: patch }, { new: true });
    return doc ? toUserRecord(doc) : null;
  }

  async deleteById(id: string): Promise<boolean> {
    const res = await UserModel.findByIdAndDelete(id);
    return Boolean(res);
  }
}

export class InMemoryAuthRepository implements AuthRepository {
  private readonly users = new Map<string, UserRecord>();

  async findByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.trim().toLowerCase();
    for (const user of this.users.values()) {
      if (user.email === normalized) return { ...user, refreshTokens: [...user.refreshTokens] };
    }
    return null;
  }

  async findById(id: string): Promise<UserRecord | null> {
    const user = this.users.get(id);
    return user ? { ...user, refreshTokens: [...user.refreshTokens] } : null;
  }

  async findByVerificationTokenHash(tokenHash: string): Promise<UserRecord | null> {
    for (const user of this.users.values()) {
      if (user.verificationTokenHash === tokenHash) {
        return { ...user, refreshTokens: [...user.refreshTokens] };
      }
    }
    return null;
  }

  async findByResetTokenHash(tokenHash: string): Promise<UserRecord | null> {
    for (const user of this.users.values()) {
      if (user.resetTokenHash === tokenHash) {
        return { ...user, refreshTokens: [...user.refreshTokens] };
      }
    }
    return null;
  }

  async findByRefreshTokenHash(tokenHash: string): Promise<UserRecord | null> {
    for (const user of this.users.values()) {
      if (user.refreshTokens.some((t) => t.tokenHash === tokenHash)) {
        return { ...user, refreshTokens: [...user.refreshTokens] };
      }
    }
    return null;
  }

  async create(input: CreateUserInput): Promise<UserRecord> {
    const id = crypto.randomUUID();
    const record: UserRecord = {
      id,
      email: input.email.trim().toLowerCase(),
      passwordHash: input.passwordHash,
      displayName: input.displayName,
      roles: [...input.roles],
      status: 'active',
      emailVerified: false,
      locale: input.locale,
      verificationTokenHash: input.verificationTokenHash,
      verificationTokenExpiresAt: input.verificationTokenExpiresAt,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      refreshTokens: [],
    };
    this.users.set(id, record);
    return { ...record, refreshTokens: [] };
  }

  async updateById(id: string, patch: Partial<Omit<UserRecord, 'id'>>): Promise<UserRecord | null> {
    const existing = this.users.get(id);
    if (!existing) return null;
    const updated: UserRecord = { ...existing, ...patch };
    this.users.set(id, updated);
    return { ...updated, refreshTokens: [...updated.refreshTokens] };
  }

  async deleteById(id: string): Promise<boolean> {
    return this.users.delete(id);
  }
}
