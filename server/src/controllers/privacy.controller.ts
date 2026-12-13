import fs from 'fs/promises';
import { NextFunction, Request, Response } from 'express';
import { AuditLog } from '../models/AuditLog';
import { DiscoveredSkill } from '../models/DiscoveredSkill';
import { DocumentRecord } from '../models/DocumentRecord';
import { Employee } from '../models/Employee';
import { PeerEndorsement } from '../models/PeerEndorsement';
import { User } from '../models/User';
import { recordAuditLog } from '../services/auditService';
import { clearAuthCookie } from '../utils/auth';

export async function updateMyConsent(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { allowAiDiscovery, allowInternalMobilityMatching, allowPeerAnalytics } = req.body as {
      allowAiDiscovery?: boolean;
      allowInternalMobilityMatching?: boolean;
      allowPeerAnalytics?: boolean;
    };

    const employee = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (!employee) {
      res.status(404).json({ status: 'error', message: 'Employee profile not found' });
      return;
    }

    employee.consentSettings = {
      allowAiDiscovery:
        allowAiDiscovery !== undefined
          ? Boolean(allowAiDiscovery)
          : employee.consentSettings?.allowAiDiscovery ?? true,
      allowInternalMobilityMatching:
        allowInternalMobilityMatching !== undefined
          ? Boolean(allowInternalMobilityMatching)
          : employee.consentSettings?.allowInternalMobilityMatching ?? true,
      allowPeerAnalytics:
        allowPeerAnalytics !== undefined
          ? Boolean(allowPeerAnalytics)
          : employee.consentSettings?.allowPeerAnalytics ?? true,
      updatedAt: new Date(),
    };
    await employee.save();

    await recordAuditLog({
      organizationId: auth.user.organizationId,
      actorUserId: auth.user._id,
      actorName: auth.user.fullName,
      actorRole: auth.user.role,
      action: 'UPDATE_CONSENT',
      targetEmployeeId: employee._id,
      details: `AI=${employee.consentSettings.allowAiDiscovery}, Mobility=${employee.consentSettings.allowInternalMobilityMatching}`,
    });

    res.status(200).json({ status: 'ok', consentSettings: employee.consentSettings });
  } catch (error) {
    next(error);
  }
}

export async function getAccessLogs(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;

    if (auth.user.role === 'hr_admin') {
      const logs = await AuditLog.find({ organizationId: auth.user.organizationId })
        .sort({ createdAt: -1 })
        .limit(50);
      res.status(200).json({ status: 'ok', logs });
      return;
    }

    const me = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });
    if (!me) {
      res.status(200).json({ status: 'ok', logs: [] });
      return;
    }

    const logs = await AuditLog.find({
      organizationId: auth.user.organizationId,
      $or: [{ targetEmployeeId: me._id }, { actorUserId: auth.user._id }],
    })
      .sort({ createdAt: -1 })
      .limit(50);

    res.status(200).json({ status: 'ok', logs });
  } catch (error) {
    next(error);
  }
}

export async function exportMyData(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const employee = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });

    const [documents, discoveredSkills, givenEndorsements, receivedEndorsements] = employee
      ? await Promise.all([
          DocumentRecord.find({
            organizationId: auth.user.organizationId,
            employeeId: employee._id,
          }).select('-extractedText'),
          DiscoveredSkill.find({
            organizationId: auth.user.organizationId,
            employeeId: employee._id,
          }),
          PeerEndorsement.find({
            organizationId: auth.user.organizationId,
            giverEmployeeId: employee._id,
          }),
          PeerEndorsement.find({
            organizationId: auth.user.organizationId,
            recipientEmployeeId: employee._id,
            visibility: 'recipient_and_hr',
            moderationStatus: 'approved',
          }),
        ])
      : [[], [], [], []];

    await recordAuditLog({
      organizationId: auth.user.organizationId,
      actorUserId: auth.user._id,
      actorName: auth.user.fullName,
      actorRole: auth.user.role,
      action: 'EXPORT_MY_DATA',
      targetEmployeeId: employee?._id,
    });

    res.status(200).json({
      status: 'ok',
      exportedAt: new Date().toISOString(),
      user: auth.user.toJSON(),
      organization: auth.organization,
      employee,
      documents,
      discoveredSkills,
      peerEndorsements: { given: givenEndorsements, received: receivedEndorsements },
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteMyAccount(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    if (auth.user.role === 'hr_admin') {
      const hrCount = await User.countDocuments({
        organizationId: auth.user.organizationId,
        role: 'hr_admin',
        status: 'active',
      });
      if (hrCount <= 1) {
        res.status(400).json({
          status: 'error',
          message: 'Cannot delete the sole active HR/Admin of an organization.',
        });
        return;
      }
    }

    const employee = await Employee.findOne({
      userId: auth.user._id,
      organizationId: auth.user.organizationId,
    });

    if (employee) {
      const docs = await DocumentRecord.find({
        organizationId: auth.user.organizationId,
        employeeId: employee._id,
      }).select('+storagePath');

      for (const doc of docs) {
        if (doc.storagePath) {
          await fs.unlink(doc.storagePath).catch(() => undefined);
        }
      }

      await Promise.all([
        DocumentRecord.deleteMany({
          organizationId: auth.user.organizationId,
          employeeId: employee._id,
        }),
        DiscoveredSkill.deleteMany({
          organizationId: auth.user.organizationId,
          employeeId: employee._id,
        }),
        PeerEndorsement.deleteMany({
          organizationId: auth.user.organizationId,
          $or: [{ giverEmployeeId: employee._id }, { recipientEmployeeId: employee._id }],
        }),
        Employee.deleteOne({ _id: employee._id }),
      ]);
    }

    await User.deleteOne({ _id: auth.user._id });
    clearAuthCookie(res);

    res.status(200).json({ status: 'ok', message: 'Account and personal records deleted.' });
  } catch (error) {
    next(error);
  }
}
