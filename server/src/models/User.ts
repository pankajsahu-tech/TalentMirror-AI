import mongoose, { Document, Schema, Types } from 'mongoose';

export type UserRole = 'hr_admin' | 'employee';
export type UserStatus = 'active' | 'invited' | 'disabled';

export interface IUser extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  fullName: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  status: UserStatus;
  inviteTokenHash?: string;
  inviteExpiresAt?: Date;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required'],
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters'],
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    passwordHash: {
      type: String,
      select: false,
    },
    role: {
      type: String,
      enum: {
        values: ['hr_admin', 'employee'],
        message: 'Role must be hr_admin or employee',
      },
      required: true,
    },
    status: {
      type: String,
      enum: ['active', 'invited', 'disabled'],
      default: 'active',
    },
    inviteTokenHash: {
      type: String,
      select: false,
    },
    inviteExpiresAt: {
      type: Date,
      select: false,
    },
    lastLoginAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.passwordHash;
        delete ret.inviteTokenHash;
        delete ret.inviteExpiresAt;
        return ret;
      },
    },
  }
);

userSchema.index({ organizationId: 1, role: 1 });
userSchema.index({ inviteTokenHash: 1 }, { sparse: true });

export const User = mongoose.model<IUser>('User', userSchema);
