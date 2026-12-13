import mongoose, { Document, Schema, Types } from 'mongoose';

export type OnboardingStatus = 'invited' | 'active' | 'imported';
export type RecordSource = 'invite' | 'manual' | 'csv_import' | 'resume_upload';

export interface IDeclaredSkill {
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
}

export interface IExperienceItem {
  company: string;
  title: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description?: string;
}

export interface IEducationItem {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  graduationYear?: string;
}

export interface ICertificationItem {
  name: string;
  issuer: string;
  issueDate?: string;
  credentialId?: string;
}

export interface IProjectItem {
  name: string;
  role: string;
  summary: string;
  technologies: string[];
  duration?: string;
}

export interface IEmployee extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId?: Types.ObjectId;
  fullName: string;
  email: string;
  department: string;
  currentTitle: string;
  location?: string;
  phone?: string;
  linkedInUrl?: string;
  bio?: string;
  declaredSkills: IDeclaredSkill[];
  experience: IExperienceItem[];
  education: IEducationItem[];
  certifications: ICertificationItem[];
  projectHistory: IProjectItem[];
  careerInterests: string[];
  availabilityStatus: 'available' | 'partially_available' | 'allocated';
  consentSettings: {
    allowAiDiscovery: boolean;
    allowInternalMobilityMatching: boolean;
    allowPeerAnalytics: boolean;
    updatedAt?: Date;
  };
  onboardingStatus: OnboardingStatus;
  source: RecordSource;
  lastDiscoveryStatus?: 'idle' | 'processing' | 'completed' | 'failed';
  lastDiscoveryError?: string;
  lastDiscoveryAt?: Date;
  invitedBy?: Types.ObjectId;
  joinedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const declaredSkillSchema = new Schema<IDeclaredSkill>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced', 'expert'],
      default: 'intermediate',
    },
    yearsOfExperience: { type: Number, min: 0, max: 60 },
  },
  { _id: false }
);

const experienceSchema = new Schema<IExperienceItem>(
  {
    company: { type: String, required: true, trim: true, maxlength: 120 },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    startDate: { type: String, required: true, trim: true, maxlength: 30 },
    endDate: { type: String, trim: true, maxlength: 30 },
    current: { type: Boolean, default: false },
    description: { type: String, trim: true, maxlength: 1000 },
  },
  { _id: false }
);

const educationSchema = new Schema<IEducationItem>(
  {
    institution: { type: String, required: true, trim: true, maxlength: 150 },
    degree: { type: String, required: true, trim: true, maxlength: 120 },
    fieldOfStudy: { type: String, trim: true, maxlength: 120 },
    graduationYear: { type: String, trim: true, maxlength: 10 },
  },
  { _id: false }
);

const certificationSchema = new Schema<ICertificationItem>(
  {
    name: { type: String, required: true, trim: true, maxlength: 150 },
    issuer: { type: String, required: true, trim: true, maxlength: 120 },
    issueDate: { type: String, trim: true, maxlength: 30 },
    credentialId: { type: String, trim: true, maxlength: 100 },
  },
  { _id: false }
);

const projectSchema = new Schema<IProjectItem>(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    summary: { type: String, required: true, trim: true, maxlength: 1000 },
    technologies: { type: [String], default: [] },
    duration: { type: String, trim: true, maxlength: 60 },
  },
  { _id: false }
);

const employeeSchema = new Schema<IEmployee>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization reference is required'],
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      maxlength: [100, 'Full name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    department: {
      type: String,
      required: [true, 'Department is required'],
      trim: true,
      maxlength: [80, 'Department cannot exceed 80 characters'],
    },
    currentTitle: {
      type: String,
      required: [true, 'Current title is required'],
      trim: true,
      maxlength: [100, 'Current title cannot exceed 100 characters'],
    },
    location: { type: String, trim: true, maxlength: 100 },
    phone: { type: String, trim: true, maxlength: 30 },
    linkedInUrl: { type: String, trim: true, maxlength: 250 },
    bio: { type: String, trim: true, maxlength: 1000 },
    declaredSkills: { type: [declaredSkillSchema], default: [] },
    experience: { type: [experienceSchema], default: [] },
    education: { type: [educationSchema], default: [] },
    certifications: { type: [certificationSchema], default: [] },
    projectHistory: { type: [projectSchema], default: [] },
    careerInterests: { type: [String], default: [] },
    availabilityStatus: {
      type: String,
      enum: ['available', 'partially_available', 'allocated'],
      default: 'available',
    },
    consentSettings: {
      allowAiDiscovery: { type: Boolean, default: true },
      allowInternalMobilityMatching: { type: Boolean, default: true },
      allowPeerAnalytics: { type: Boolean, default: true },
      updatedAt: { type: Date },
    },
    onboardingStatus: {
      type: String,
      enum: ['invited', 'active', 'imported'],
      default: 'invited',
    },
    source: {
      type: String,
      enum: ['invite', 'manual', 'csv_import', 'resume_upload'],
      default: 'invite',
    },
    lastDiscoveryStatus: {
      type: String,
      enum: ['idle', 'processing', 'completed', 'failed'],
      default: 'idle',
    },
    lastDiscoveryError: {
      type: String,
      trim: true,
    },
    lastDiscoveryAt: {
      type: Date,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    joinedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

employeeSchema.index(
  { organizationId: 1, userId: 1 },
  { unique: true, partialFilterExpression: { userId: { $exists: true, $type: 'objectId' } } }
);
employeeSchema.index({ organizationId: 1, email: 1 }, { unique: true });
employeeSchema.index({ organizationId: 1, department: 1 });
employeeSchema.index({ organizationId: 1, onboardingStatus: 1 });

export const Employee = mongoose.model<IEmployee>('Employee', employeeSchema);
