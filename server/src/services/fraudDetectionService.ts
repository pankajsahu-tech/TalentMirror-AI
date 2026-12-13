import { Types } from 'mongoose';
import { IEmployee } from '../models/Employee';
import { FraudFlagCode, PeerEndorsement } from '../models/PeerEndorsement';

export interface FraudEvaluationResult {
  sharedProjects: string[];
  fraudFlags: FraudFlagCode[];
  moderationStatus: 'approved' | 'flagged';
}

export function findSharedProjects(giver: IEmployee, recipient: IEmployee): string[] {
  const giverProjects = new Map<string, string>();
  for (const proj of giver.projectHistory || []) {
    const key = proj.name.trim().toLowerCase();
    if (key) giverProjects.set(key, proj.name.trim());
  }

  const shared: string[] = [];
  for (const proj of recipient.projectHistory || []) {
    const key = proj.name.trim().toLowerCase();
    if (key && giverProjects.has(key)) {
      shared.push(giverProjects.get(key)!);
    }
  }
  return shared;
}

/**
 * Checks if adding edge (giver -> recipient) creates a directed endorsement ring
 * of length >= 3 (e.g. A -> B -> C -> A) within the last 30 days.
 */
async function detectsEndorsementRing(
  organizationId: Types.ObjectId,
  giverId: string,
  recipientId: string
): Promise<boolean> {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const recentEdges = await PeerEndorsement.find({
    organizationId,
    createdAt: { $gte: thirtyDaysAgo },
    moderationStatus: { $ne: 'rejected' },
  }).select('giverEmployeeId recipientEmployeeId');

  const adj = new Map<string, Set<string>>();
  for (const edge of recentEdges) {
    const from = edge.giverEmployeeId.toString();
    const to = edge.recipientEmployeeId.toString();
    if (!adj.has(from)) adj.set(from, new Set());
    adj.get(from)!.add(to);
  }

  // BFS from recipientId looking for giverId at depth >= 2 (so total cycle >= 3)
  const queue: Array<{ node: string; depth: number }> = [{ node: recipientId, depth: 0 }];
  const visited = new Set<string>([recipientId]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.depth >= 4) continue;

    const neighbors = adj.get(current.node);
    if (!neighbors) continue;

    for (const nextNode of neighbors) {
      if (nextNode === giverId && current.depth >= 1) {
        return true;
      }
      if (!visited.has(nextNode)) {
        visited.add(nextNode);
        queue.push({ node: nextNode, depth: current.depth + 1 });
      }
    }
  }

  return false;
}

/**
 * Deterministic fraud & integrity evaluation for peer endorsements.
 * Never uses AI for fraud scoring.
 */
export async function evaluateEndorsementIntegrity(
  organizationId: Types.ObjectId,
  giver: IEmployee,
  recipient: IEmployee
): Promise<FraudEvaluationResult> {
  const fraudFlags: FraudFlagCode[] = [];
  const giverId = giver._id.toString();
  const recipientId = recipient._id.toString();

  // 1. Shared project participation verification
  const sharedProjects = findSharedProjects(giver, recipient);
  if (sharedProjects.length === 0) {
    fraudFlags.push('NO_SHARED_PROJECT');
  }

  // 2. Reciprocal endorsement detection (recipient endorsed giver in last 30 days)
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const reciprocalExists = await PeerEndorsement.exists({
    organizationId,
    giverEmployeeId: recipient._id,
    recipientEmployeeId: giver._id,
    createdAt: { $gte: thirtyDaysAgo },
    moderationStatus: { $ne: 'rejected' },
  });
  if (reciprocalExists) {
    fraudFlags.push('RECIPROCAL_ENDORSEMENT');
  }

  // 3. Endorsement ring detection (A -> B -> C -> A)
  const ringDetected = await detectsEndorsementRing(organizationId, giverId, recipientId);
  if (ringDetected) {
    fraudFlags.push('ENDORSEMENT_RING');
  }

  // 4. Abnormal velocity detection (>= 5 endorsements in 24 hours by giver)
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const recentCount = await PeerEndorsement.countDocuments({
    organizationId,
    giverEmployeeId: giver._id,
    createdAt: { $gte: oneDayAgo },
  });
  if (recentCount >= 5) {
    fraudFlags.push('ABNORMAL_VELOCITY');
  }

  return {
    sharedProjects,
    fraudFlags,
    moderationStatus: fraudFlags.length > 0 ? 'flagged' : 'approved',
  };
}
