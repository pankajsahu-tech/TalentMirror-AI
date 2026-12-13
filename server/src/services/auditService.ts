import { Types } from 'mongoose';
import { AuditLog } from '../models/AuditLog';

export async function recordAuditLog(params: {
  organizationId: Types.ObjectId;
  actorUserId: Types.ObjectId;
  actorName: string;
  actorRole: 'hr_admin' | 'employee';
  action: string;
  targetEmployeeId?: Types.ObjectId;
  details?: string;
}): Promise<void> {
  try {
    await AuditLog.create(params);
  } catch {
    // Non-blocking audit write
  }
}
