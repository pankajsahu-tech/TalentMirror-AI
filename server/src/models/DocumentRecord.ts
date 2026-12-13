import mongoose, { Document, Schema, Types } from 'mongoose';

export type DocumentProcessingStatus = 'uploaded' | 'processing' | 'processed' | 'failed';
export type DocumentReviewStatus = 'pending_review' | 'confirmed' | 'rejected';

export interface IExtractedProfile {
  fullName?: string;
  email?: string;
  phone?: string;
  summary?: string;
  detectedKeywords: string[];
}

export interface IDocumentRecord extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  employeeId?: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  originalName: string;
  storedName: string;
  storagePath: string;
  mimeType: string;
  fileExtension: '.pdf' | '.docx' | '.txt';
  sizeBytes: number;
  checksumSha256: string;
  processingStatus: DocumentProcessingStatus;
  reviewStatus: DocumentReviewStatus;
  extractedText?: string;
  extractedProfile?: IExtractedProfile;
  errorMessage?: string;
  reviewedBy?: Types.ObjectId;
  reviewedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const extractedProfileSchema = new Schema<IExtractedProfile>(
  {
    fullName: { type: String, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true, maxlength: 150 },
    phone: { type: String, trim: true, maxlength: 40 },
    summary: { type: String, trim: true, maxlength: 1200 },
    detectedKeywords: { type: [String], default: [] },
  },
  { _id: false }
);

const documentRecordSchema = new Schema<IDocumentRecord>(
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
      index: true,
    },
    uploadedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    originalName: { type: String, required: true, trim: true, maxlength: 255 },
    storedName: { type: String, required: true, trim: true },
    storagePath: { type: String, required: true, select: false },
    mimeType: { type: String, required: true },
    fileExtension: {
      type: String,
      enum: ['.pdf', '.docx', '.txt'],
      required: true,
    },
    sizeBytes: { type: Number, required: true, min: 1 },
    checksumSha256: { type: String, required: true },
    processingStatus: {
      type: String,
      enum: ['uploaded', 'processing', 'processed', 'failed'],
      default: 'uploaded',
    },
    reviewStatus: {
      type: String,
      enum: ['pending_review', 'confirmed', 'rejected'],
      default: 'pending_review',
    },
    extractedText: { type: String },
    extractedProfile: { type: extractedProfileSchema },
    errorMessage: { type: String },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    reviewedAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret: Record<string, unknown>) => {
        delete ret.storagePath;
        return ret;
      },
    },
  }
);

documentRecordSchema.index({ organizationId: 1, checksumSha256: 1 }, { unique: true });
documentRecordSchema.index({ organizationId: 1, reviewStatus: 1 });
documentRecordSchema.index({ organizationId: 1, employeeId: 1 });

export const DocumentRecord = mongoose.model<IDocumentRecord>(
  'DocumentRecord',
  documentRecordSchema
);
