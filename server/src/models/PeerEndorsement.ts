import mongoose, { Document, Schema, Types } from 'mongoose';

export type EndorsementVisibility = 'recipient_and_hr' | 'hr_only';
export type ModerationStatus = 'approved' | 'flagged' | 'rejected';
export type FraudFlagCode =
  | 'NO_SHARED_PROJECT'
  | 'RECIPROCAL_ENDORSEMENT'
  | 'ENDORSEMENT_RING'
  | 'ABNORMAL_VELOCITY';

export interface IPeerEndorsement extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  giverEmployeeId: Types.ObjectId;
  recipientEmployeeId: Types.ObjectId;
  giverName: string;
  recipientName: string;
  skillName: string;
  normalizedSkillKey: string;
  context: string;
  growthSuggestion?: string;
  visibility: EndorsementVisibility;
  sharedProjects: string[];
  fraudFlags: FraudFlagCode[];
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  moderatedBy?: Types.ObjectId;
  moderatedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const peerEndorsementSchema = new Schema<IPeerEndorsement>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    giverEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    recipientEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    giverName: { type: String, required: true, trim: true },
    recipientName: { type: String, required: true, trim: true },
    skillName: {
      type: String,
      required: [true, 'Skill name is required'],
      trim: true,
      maxlength: 100,
    },
    normalizedSkillKey: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    context: {
      type: String,
      required: [true, 'Supporting context is required'],
      trim: true,
      minlength: [10, 'Supporting context must be at least 10 characters'],
      maxlength: [1000, 'Supporting context cannot exceed 1000 characters'],
    },
    growthSuggestion: {
      type: String,
      trim: true,
      maxlength: [600, 'Growth suggestion cannot exceed 600 characters'],
    },
    visibility: {
      type: String,
      enum: ['recipient_and_hr', 'hr_only'],
      default: 'recipient_and_hr',
    },
    sharedProjects: {
      type: [String],
      default: [],
    },
    fraudFlags: {
      type: [String],
      enum: [
        'NO_SHARED_PROJECT',
        'RECIPROCAL_ENDORSEMENT',
        'ENDORSEMENT_RING',
        'ABNORMAL_VELOCITY',
      ],
      default: [],
    },
    moderationStatus: {
      type: String,
      enum: ['approved', 'flagged', 'rejected'],
      default: 'approved',
      index: true,
    },
    moderationNote: { type: String, trim: true, maxlength: 400 },
    moderatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    moderatedAt: { type: Date },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate endorsement for the same giver -> recipient + skill within an org
peerEndorsementSchema.index(
  { organizationId: 1, giverEmployeeId: 1, recipientEmployeeId: 1, normalizedSkillKey: 1 },
  { unique: true }
);
peerEndorsementSchema.index({ organizationId: 1, moderationStatus: 1, createdAt: -1 });
peerEndorsementSchema.index({ organizationId: 1, recipientEmployeeId: 1, visibility: 1 });

export const PeerEndorsement = mongoose.model<IPeerEndorsement>(
  'PeerEndorsement',
  peerEndorsementSchema
);
