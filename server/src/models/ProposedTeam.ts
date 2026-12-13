import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IProposedTeam extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  memberIds: Types.ObjectId[];
  notes?: string;
  createdBy: Types.ObjectId;
  status: 'proposed' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

const proposedTeamSchema = new Schema<IProposedTeam>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Team proposal name is required'],
      trim: true,
      maxlength: 120,
    },
    memberIds: [{ type: Schema.Types.ObjectId, ref: 'Employee', required: true }],
    notes: { type: String, trim: true, maxlength: 600 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['proposed', 'archived'],
      default: 'proposed',
    },
  },
  {
    timestamps: true,
  }
);

proposedTeamSchema.index({ organizationId: 1, projectId: 1, createdAt: -1 });

export const ProposedTeam = mongoose.model<IProposedTeam>('ProposedTeam', proposedTeamSchema);
