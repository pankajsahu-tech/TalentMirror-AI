import mongoose, { Document, Schema, Types } from 'mongoose';

export type SkillPriority = 'must_have' | 'nice_to_have';
export type AvailabilityExpectation = 'full_time' | 'part_time' | 'flexible';
export type ProjectStatus = 'draft' | 'confirmed' | 'active' | 'completed';

export interface IProjectRequiredSkill {
  name: string;
  priority: SkillPriority;
  minYears?: number;
}

export interface IProjectWeights {
  skill: number;
  experience: number;
  availability: number;
  roleAlignment: number;
  leadership: number;
}

export interface IProject extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  createdBy: Types.ObjectId;
  title: string;
  description: string;
  targetDepartment?: string;
  requiredSkills: IProjectRequiredSkill[];
  minExperienceYears: number;
  duration: string;
  teamSize: number;
  availabilityExpectation: AvailabilityExpectation;
  leadershipRequired: boolean;
  leadershipDetails?: string;
  weights: IProjectWeights;
  selectedCandidateIds: Types.ObjectId[];
  status: ProjectStatus;
  createdAt: Date;
  updatedAt: Date;
}

const requiredSkillSchema = new Schema<IProjectRequiredSkill>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    priority: {
      type: String,
      enum: ['must_have', 'nice_to_have'],
      default: 'must_have',
    },
    minYears: { type: Number, min: 0, max: 50 },
  },
  { _id: false }
);

const weightsSchema = new Schema<IProjectWeights>(
  {
    skill: { type: Number, default: 40, min: 0, max: 100 },
    experience: { type: Number, default: 20, min: 0, max: 100 },
    availability: { type: Number, default: 15, min: 0, max: 100 },
    roleAlignment: { type: Number, default: 15, min: 0, max: 100 },
    leadership: { type: Number, default: 10, min: 0, max: 100 },
  },
  { _id: false }
);

const projectSchema = new Schema<IProject>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      required: [true, 'Project description is required'],
      trim: true,
      maxlength: 3000,
    },
    targetDepartment: { type: String, trim: true, maxlength: 80 },
    requiredSkills: { type: [requiredSkillSchema], default: [] },
    minExperienceYears: { type: Number, default: 0, min: 0, max: 40 },
    duration: { type: String, required: true, trim: true, maxlength: 80 },
    teamSize: { type: Number, required: true, min: 1, max: 200 },
    availabilityExpectation: {
      type: String,
      enum: ['full_time', 'part_time', 'flexible'],
      default: 'full_time',
    },
    leadershipRequired: { type: Boolean, default: false },
    leadershipDetails: { type: String, trim: true, maxlength: 500 },
    weights: { type: weightsSchema, default: () => ({}) },
    selectedCandidateIds: [{ type: Schema.Types.ObjectId, ref: 'Employee' }],
    status: {
      type: String,
      enum: ['draft', 'confirmed', 'active', 'completed'],
      default: 'confirmed',
    },
  },
  {
    timestamps: true,
  }
);

projectSchema.index({ organizationId: 1, status: 1, createdAt: -1 });

export const Project = mongoose.model<IProject>('Project', projectSchema);
