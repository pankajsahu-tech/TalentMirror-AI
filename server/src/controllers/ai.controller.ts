import { NextFunction, Request, Response } from 'express';
import { DiscoveredSkill, DiscoveredSkillStatus } from '../models/DiscoveredSkill';
import { DocumentRecord } from '../models/DocumentRecord';
import { Employee, IEmployee } from '../models/Employee';
import {
  buildEmployeeSourceCorpus,
  verifyEvidenceAgainstCorpus,
} from '../services/evidenceVerifier';
import {
  createGeminiClient,
  extractHiddenSkillsWithGemini,
  GeminiServiceError,
} from '../services/geminiDiscoveryService';
import { normalizeSkillSemantically } from '../services/skillNormalizationService';

async function resolveAuthorizedEmployee(
  req: Request,
  employeeId: string
): Promise<{ employee: IEmployee | null; forbidden: boolean }> {
  const auth = req.auth!;
  const employee = await Employee.findOne({
    _id: employeeId,
    organizationId: auth.user.organizationId,
  });

  if (!employee) {
    return { employee: null, forbidden: false };
  }

  if (
    auth.user.role === 'employee' &&
    employee.userId?.toString() !== auth.user._id.toString()
  ) {
    return { employee: null, forbidden: true };
  }

  return { employee, forbidden: false };
}

export async function runDiscoveryForEmployee(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const employeeId = String(req.params.employeeId);
    const { employee, forbidden } = await resolveAuthorizedEmployee(req, employeeId);

    if (forbidden) {
      res.status(403).json({ status: 'error', message: 'Forbidden: cannot run discovery for another employee' });
      return;
    }
    if (!employee) {
      res.status(404).json({ status: 'error', message: 'Employee not found in your organization' });
      return;
    }

    const documents = await DocumentRecord.find({
      organizationId: auth.user.organizationId,
      employeeId: employee._id,
      processingStatus: 'processed',
    }).select('+extractedText');

    const corpus = buildEmployeeSourceCorpus(employee, documents);
    if (corpus.length === 0) {
      res.status(400).json({
        status: 'error',
        message: 'Add profile details or upload a processed resume/document before running AI discovery.',
      });
      return;
    }

    employee.lastDiscoveryStatus = 'processing';
    employee.lastDiscoveryError = undefined;
    await employee.save();

    try {
      const aiClient = createGeminiClient();
      const rawCandidates = await extractHiddenSkillsWithGemini(employee, corpus, aiClient);

      let rejectedUnsupportedCount = 0;
      const savedSkills = [];

      const titleLower = employee.currentTitle.toLowerCase();
      const declaredSet = new Set(employee.declaredSkills.map((s) => s.name.toLowerCase()));

      for (const candidate of rawCandidates) {
        const verification = verifyEvidenceAgainstCorpus(candidate.evidenceQuotation, corpus);
        if (!verification.valid) {
          rejectedUnsupportedCount++;
          continue;
        }

        const norm = await normalizeSkillSemantically(candidate.skillName, aiClient);
        const skillLower = candidate.skillName.toLowerCase();
        const isHiddenFromTitle =
          !titleLower.includes(skillLower) && !declaredSet.has(skillLower);

        const initialStatus: DiscoveredSkillStatus =
          candidate.confidence < 0.75 ? 'needs_validation' : 'ai_discovered';

        const existing = await DiscoveredSkill.findOne({
          organizationId: auth.user.organizationId,
          employeeId: employee._id,
          skillName: candidate.skillName,
        });

        if (existing) {
          existing.category = candidate.category;
          existing.confidence = candidate.confidence;
          existing.evidenceQuotation = candidate.evidenceQuotation;
          existing.sourceDocument = verification.matchedSource || candidate.sourceDocument;
          existing.lastUsedDate = candidate.lastUsedDate;
          existing.canonicalSkill = norm.canonicalSkill;
          existing.similarityScore = norm.similarityScore;
          existing.isHiddenFromTitle = isHiddenFromTitle;
          await existing.save();
          savedSkills.push(existing);
        } else {
          const created = await DiscoveredSkill.create({
            organizationId: auth.user.organizationId,
            employeeId: employee._id,
            skillName: candidate.skillName,
            canonicalSkill: norm.canonicalSkill,
            similarityScore: norm.similarityScore,
            category: candidate.category,
            confidence: candidate.confidence,
            evidenceQuotation: candidate.evidenceQuotation,
            sourceDocument: verification.matchedSource || candidate.sourceDocument,
            lastUsedDate: candidate.lastUsedDate,
            isHiddenFromTitle,
            status: initialStatus,
          });
          savedSkills.push(created);
        }
      }

      employee.lastDiscoveryStatus = 'completed';
      employee.lastDiscoveryAt = new Date();
      employee.lastDiscoveryError = undefined;
      await employee.save();

      res.status(200).json({
        status: 'ok',
        discoveredCount: savedSkills.length,
        rejectedUnsupportedCount,
        skills: savedSkills,
      });
    } catch (aiErr: unknown) {
      const msg = aiErr instanceof Error ? aiErr.message : 'AI discovery failed';
      employee.lastDiscoveryStatus = 'failed';
      employee.lastDiscoveryError = msg;
      await employee.save();

      if (aiErr instanceof GeminiServiceError) {
        res.status(aiErr.statusCode).json({ status: 'error', message: msg });
        return;
      }
      throw aiErr;
    }
  } catch (error) {
    next(error);
  }
}

export async function getDiscoveredSkills(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const employeeId = String(req.params.employeeId);
    const { employee, forbidden } = await resolveAuthorizedEmployee(req, employeeId);

    if (forbidden) {
      res.status(403).json({ status: 'error', message: 'Forbidden: cannot view another employee skills' });
      return;
    }
    if (!employee) {
      res.status(404).json({ status: 'error', message: 'Employee not found in your organization' });
      return;
    }

    const skills = await DiscoveredSkill.find({
      organizationId: auth.user.organizationId,
      employeeId: employee._id,
    }).sort({ confidence: -1, createdAt: -1 });

    res.status(200).json({
      status: 'ok',
      lastDiscoveryStatus: employee.lastDiscoveryStatus || 'idle',
      lastDiscoveryError: employee.lastDiscoveryError || null,
      lastDiscoveryAt: employee.lastDiscoveryAt || null,
      skills,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateDiscoveredSkillStatus(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { status } = req.body as { status?: DiscoveredSkillStatus };

    const employeeAllowed = new Set<DiscoveredSkillStatus>([
      'employee_approved',
      'hidden',
      'rejected',
    ]);
    const hrAllowed = new Set<DiscoveredSkillStatus>([
      'hr_verified',
      'needs_validation',
      'hidden',
      'rejected',
    ]);

    if (!status) {
      res.status(400).json({ status: 'error', message: 'Target skill status is required' });
      return;
    }

    const allowedSet = auth.user.role === 'hr_admin' ? hrAllowed : employeeAllowed;
    if (!allowedSet.has(status)) {
      res.status(403).json({
        status: 'error',
        message: `Role "${auth.user.role}" cannot set skill status to "${status}"`,
      });
      return;
    }

    const skill = await DiscoveredSkill.findOne({
      _id: req.params.skillId,
      organizationId: auth.user.organizationId,
    });

    if (!skill) {
      res.status(404).json({ status: 'error', message: 'Discovered skill not found in your organization' });
      return;
    }

    if (auth.user.role === 'employee') {
      const ownEmployee = await Employee.findOne({
        _id: skill.employeeId,
        userId: auth.user._id,
        organizationId: auth.user.organizationId,
      });
      if (!ownEmployee) {
        res.status(403).json({ status: 'error', message: 'Forbidden: cannot modify another employee skill' });
        return;
      }
    }

    skill.status = status;
    skill.statusUpdatedBy = auth.user._id;
    skill.statusUpdatedAt = new Date();
    await skill.save();

    res.status(200).json({ status: 'ok', skill });
  } catch (error) {
    next(error);
  }
}
