import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAuditLog extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  actorName: string;
  actorRole: 'hr_admin' | 'employee';
  action: string;
  targetEmployeeId?: Types.ObjectId;
  details?: string;
  createdAt: Date;
}

const auditLogSchema = new Schema<IAuditLog>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    actorUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    actorName: { type: String, required: true, trim: true },
    actorRole: {
      type: String,
      enum: ['hr_admin', 'employee'],
      required: true,
    },
    action: { type: String, required: true, trim: true, maxlength: 100 },
    targetEmployeeId: {
      type: Schema.Types.ObjectId,
      ref: 'Employee',
      index: true,
    },
    details: { type: String, trim: true, maxlength: 500 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

auditLogSchema.index({ organizationId: 1, createdAt: -1 });
auditLogSchema.index({ organizationId: 1, targetEmployeeId: 1, createdAt: -1 });

export const AuditLog = mongoose.model<IAuditLog>('AuditLog', auditLogSchema);
