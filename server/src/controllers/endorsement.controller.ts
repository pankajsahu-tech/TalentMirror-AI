import { NextFunction, Request, Response } from 'express';
import { Employee } from '../models/Employee';
import { EndorsementVisibility, PeerEndorsement } from '../models/PeerEndorsement';
import { summarizePeerFeedbackWithGemini } from '../services/feedbackSummaryService';
import { evaluateEndorsementIntegrity } from '../services/fraudDetectionService';
import { GeminiServiceError } from '../services/geminiDiscoveryService';

export async function listColleagues(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const colleagues = await Employee.find({
      organizationId: auth.user.organizationId,
      userId: { $ne: auth.user._id },
    })
      .select('_id fullName department currentTitle')
      .sort({ fullName: 1 });

    res.status(200).json({ status: 'ok', colleagues });
  } catch (error) {
    next(error);
  }
}

export async function createEndorsement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { recipientEmployeeId, skillName, context, growthSuggestion, visibility } = req.body as {
      recipientEmployeeId?: string;
      skillName?: string;
      context?: string;
      growthSuggestion?: string;
      visibility?: EndorsementVisibility;
    };

    if (!recipientEmployeeId || !skillName || !context) {
      res.status(400).json({
        status: 'error',
        message: 'Recipient, skill name, and supporting context are required',
      });
      return;
    }

    const giver = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (!giver) {
      res.status(400).json({
        status: 'error',
        message: 'Please create your employee profile before recognizing colleagues',
      });
      return;
    }

    const recipient = await Employee.findOne({
      _id: recipientEmployeeId,
      organizationId: auth.user.organizationId,
    });
    if (!recipient) {
      res.status(404).json({ status: 'error', message: 'Colleague not found in your organization' });
      return;
    }

    if (giver._id.toString() === recipient._id.toString()) {
      res.status(400).json({ status: 'error', message: 'You cannot endorse yourself' });
      return;
    }

    const normalizedSkillKey = skillName.trim().toLowerCase();
    const duplicate = await PeerEndorsement.findOne({
      organizationId: auth.user.organizationId,
      giverEmployeeId: giver._id,
      recipientEmployeeId: recipient._id,
      normalizedSkillKey,
    });
    if (duplicate) {
      res.status(409).json({
        status: 'error',
        message: `You have already endorsed ${recipient.fullName} for "${skillName.trim()}"`,
      });
      return;
    }

    const integrity = await evaluateEndorsementIntegrity(
      auth.user.organizationId,
      giver,
      recipient
    );

    const resolvedVisibility: EndorsementVisibility =
      visibility === 'hr_only' ? 'hr_only' : 'recipient_and_hr';

    const endorsement = await PeerEndorsement.create({
      organizationId: auth.user.organizationId,
      giverEmployeeId: giver._id,
      recipientEmployeeId: recipient._id,
      giverName: giver.fullName,
      recipientName: recipient.fullName,
      skillName: skillName.trim(),
      normalizedSkillKey,
      context: context.trim(),
      growthSuggestion: growthSuggestion?.trim() || undefined,
      visibility: resolvedVisibility,
      sharedProjects: integrity.sharedProjects,
      fraudFlags: integrity.fraudFlags,
      moderationStatus: integrity.moderationStatus,
    });

    res.status(201).json({
      status: 'ok',
      endorsement,
    });
  } catch (error) {
    next(error);
  }
}

export async function getMyReceivedFeedback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const me = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (!me) {
      res.status(200).json({ status: 'ok', endorsements: [] });
      return;
    }

    // Enforce privacy permissions (never show hr_only) & moderation (only approved)
    const endorsements = await PeerEndorsement.find({
      organizationId: auth.user.organizationId,
      recipientEmployeeId: me._id,
      moderationStatus: 'approved',
      visibility: 'recipient_and_hr',
    }).sort({ createdAt: -1 });

    res.status(200).json({ status: 'ok', endorsements });
  } catch (error) {
    next(error);
  }
}

export async function getMyGivenFeedback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const me = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (!me) {
      res.status(200).json({ status: 'ok', endorsements: [] });
      return;
    }

    const endorsements = await PeerEndorsement.find({
      organizationId: auth.user.organizationId,
      giverEmployeeId: me._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({ status: 'ok', endorsements });
  } catch (error) {
    next(error);
  }
}

export async function summarizeMyFeedback(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const me = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (!me) {
      res.status(404).json({ status: 'error', message: 'Employee profile not found' });
      return;
    }

    const approvedEndorsements = await PeerEndorsement.find({
      organizationId: auth.user.organizationId,
      recipientEmployeeId: me._id,
      moderationStatus: 'approved',
      visibility: 'recipient_and_hr',
    }).sort({ createdAt: -1 });

    try {
      const summary = await summarizePeerFeedbackWithGemini(me.fullName, approvedEndorsements);
      res.status(200).json({
        status: 'ok',
        feedbackCount: approvedEndorsements.length,
        summary,
      });
    } catch (aiErr) {
      if (aiErr instanceof GeminiServiceError) {
        res.status(aiErr.statusCode).json({ status: 'error', message: aiErr.message });
        return;
      }
      throw aiErr;
    }
  } catch (error) {
    next(error);
  }
}

export async function getModerationQueue(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const statusFilter =
      typeof req.query.status === 'string' &&
      ['approved', 'flagged', 'rejected'].includes(req.query.status)
        ? req.query.status
        : undefined;

    const filter: Record<string, unknown> = {
      organizationId: auth.user.organizationId,
    };
    if (statusFilter) filter.moderationStatus = statusFilter;

    const endorsements = await PeerEndorsement.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ status: 'ok', endorsements });
  } catch (error) {
    next(error);
  }
}

export async function moderateEndorsement(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { action, moderationNote } = req.body as {
      action?: 'approve' | 'reject';
      moderationNote?: string;
    };

    if (action !== 'approve' && action !== 'reject') {
      res.status(400).json({ status: 'error', message: 'Action must be "approve" or "reject"' });
      return;
    }

    const endorsement = await PeerEndorsement.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });

    if (!endorsement) {
      res.status(404).json({ status: 'error', message: 'Endorsement not found in your organization' });
      return;
    }

    endorsement.moderationStatus = action === 'approve' ? 'approved' : 'rejected';
    endorsement.moderationNote = moderationNote?.trim() || undefined;
    endorsement.moderatedBy = auth.user._id;
    endorsement.moderatedAt = new Date();
    await endorsement.save();

    res.status(200).json({ status: 'ok', endorsement });
  } catch (error) {
    next(error);
  }
}

export async function getEndorsementAnalytics(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const orgId = auth.user.organizationId;

    const [statusAgg, flagsAgg, topSkillsAgg] = await Promise.all([
      PeerEndorsement.aggregate([
        { $match: { organizationId: orgId } },
        { $group: { _id: '$moderationStatus', count: { $sum: 1 } } },
      ]),
      PeerEndorsement.aggregate([
        { $match: { organizationId: orgId, fraudFlags: { $exists: true, $ne: [] } } },
        { $unwind: '$fraudFlags' },
        { $group: { _id: '$fraudFlags', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      PeerEndorsement.aggregate([
        { $match: { organizationId: orgId, moderationStatus: 'approved' } },
        { $group: { _id: '$skillName', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
    ]);

    const statusCounts: Record<string, number> = { approved: 0, flagged: 0, rejected: 0 };
    for (const row of statusAgg) {
      statusCounts[row._id] = row.count;
    }

    res.status(200).json({
      status: 'ok',
      total: statusCounts.approved + statusCounts.flagged + statusCounts.rejected,
      statusCounts,
      flagBreakdown: flagsAgg.map((f) => ({ flag: f._id, count: f.count })),
      topSkills: topSkillsAgg.map((s) => ({ skillName: s._id, count: s.count })),
    });
  } catch (error) {
    next(error);
  }
}
