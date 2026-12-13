import mongoose, { Document, Schema, Types } from 'mongoose';

export type DiscoveredSkillCategory =
  | 'technical'
  | 'soft'
  | 'transferable'
  | 'domain'
  | 'leadership'
  | 'project';

export type DiscoveredSkillStatus =
  | 'ai_discovered'
  | 'needs_validation'
  | 'employee_approved'
  | 'hr_verified'
  | 'hidden'
  | 'rejected';

export interface IDiscoveredSkill extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  employeeId: Types.ObjectId;
  skillName: string;
  canonicalSkill?: string;
  similarityScore?: number;
  category: DiscoveredSkillCategory;
  confidence: number;
  evidenceQuotation: string;
  sourceDocument: string;
  lastUsedDate?: string;
  isHiddenFromTitle: boolean;
  status: DiscoveredSkillStatus;
  statusUpdatedBy?: Types.ObjectId;
  statusUpdatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const discoveredSkillSchema = new Schema<IDiscoveredSkill>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    employeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    skillName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    canonicalSkill: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    similarityScore: {
      type: Number,
      min: 0,
      max: 1,
    },
    category: {
      type: String,
      enum: ['technical', 'soft', 'transferable', 'domain', 'leadership', 'project'],
      required: true,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    evidenceQuotation: {
      type: String,
      required: true,
      trim: true,
      maxlength: 800,
    },
    sourceDocument: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    lastUsedDate: {
      type: String,
      trim: true,
      maxlength: 40,
    },
    isHiddenFromTitle: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: [
        'ai_discovered',
        'needs_validation',
        'employee_approved',
        'hr_verified',
        'hidden',
        'rejected',
      ],
      default: 'ai_discovered',
    },
    statusUpdatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    statusUpdatedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

discoveredSkillSchema.index({ organizationId: 1, employeeId: 1, skillName: 1 }, { unique: true });
discoveredSkillSchema.index({ organizationId: 1, employeeId: 1, status: 1 });

export const DiscoveredSkill = mongoose.model<IDiscoveredSkill>(
  'DiscoveredSkill',
  discoveredSkillSchema
);
