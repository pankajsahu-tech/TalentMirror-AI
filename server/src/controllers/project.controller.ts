import { NextFunction, Request, Response } from 'express';
import { DiscoveredSkill } from '../models/DiscoveredSkill';
import { Employee } from '../models/Employee';
import { PeerEndorsement } from '../models/PeerEndorsement';
import { IProjectWeights, Project } from '../models/Project';
import { ProposedTeam } from '../models/ProposedTeam';
import { GeminiServiceError } from '../services/geminiDiscoveryService';
import {
  estimateEmployeeExperienceYears,
  scoreCandidateForProject,
} from '../services/matchingEngineService';
import {
  explainMatchWithGemini,
  parseNaturalLanguageSearchWithGemini,
  parseProjectBriefWithGemini,
} from '../services/projectAiService';
import { buildTeamRecommendation } from '../services/teamRecommendationService';

export async function parseProjectBrief(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { briefText } = req.body as { briefText?: string };
    if (!briefText || briefText.trim().length < 20) {
      res.status(400).json({
        status: 'error',
        message: 'Please provide a project brief of at least 20 characters',
      });
      return;
    }

    try {
      const parsed = await parseProjectBriefWithGemini(briefText.trim());
      res.status(200).json({ status: 'ok', parsed });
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

export async function createProject(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const {
      title,
      description,
      targetDepartment,
      requiredSkills,
      minExperienceYears,
      duration,
      teamSize,
      availabilityExpectation,
      leadershipRequired,
      leadershipDetails,
      weights,
    } = req.body as Record<string, unknown>;

    if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) {
      res.status(400).json({ status: 'error', message: 'Project title and description are required' });
      return;
    }

    const project = await Project.create({
      organizationId: auth.user.organizationId,
      createdBy: auth.user._id,
      title: title.trim(),
      description: description.trim(),
      targetDepartment: typeof targetDepartment === 'string' ? targetDepartment.trim() : undefined,
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : [],
      minExperienceYears: Number(minExperienceYears) || 0,
      duration: typeof duration === 'string' && duration.trim() ? duration.trim() : '3 months',
      teamSize: Math.max(1, Number(teamSize) || 1),
      availabilityExpectation:
        availabilityExpectation === 'part_time' || availabilityExpectation === 'flexible'
          ? availabilityExpectation
          : 'full_time',
      leadershipRequired: Boolean(leadershipRequired),
      leadershipDetails: typeof leadershipDetails === 'string' ? leadershipDetails.trim() : undefined,
      weights: weights && typeof weights === 'object' ? weights : undefined,
      status: 'confirmed',
    });

    res.status(201).json({ status: 'ok', project });
  } catch (error) {
    next(error);
  }
}

export async function listProjects(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const projects = await Project.find({ organizationId: auth.user.organizationId }).sort({
      createdAt: -1,
    });
    res.status(200).json({ status: 'ok', projects });
  } catch (error) {
    next(error);
  }
}

export async function getProjectMatches(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const project = await Project.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });
    if (!project) {
      res.status(404).json({ status: 'error', message: 'Project not found in your organization' });
      return;
    }

    const overrideWeights: Partial<IProjectWeights> = {};
    if (req.query.skill !== undefined) overrideWeights.skill = Number(req.query.skill);
    if (req.query.experience !== undefined) overrideWeights.experience = Number(req.query.experience);
    if (req.query.availability !== undefined) overrideWeights.availability = Number(req.query.availability);
    if (req.query.roleAlignment !== undefined) overrideWeights.roleAlignment = Number(req.query.roleAlignment);
    if (req.query.leadership !== undefined) overrideWeights.leadership = Number(req.query.leadership);

    const [employees, allAiSkills, allEndorsements] = await Promise.all([
      Employee.find({ organizationId: auth.user.organizationId }),
      DiscoveredSkill.find({ organizationId: auth.user.organizationId }),
      PeerEndorsement.find({
        organizationId: auth.user.organizationId,
        moderationStatus: 'approved',
      }),
    ]);

    const matches = employees
      .map((emp) => {
        const empId = emp._id.toString();
        const empSkills = allAiSkills.filter((s) => s.employeeId.toString() === empId);
        const empEndorsements = allEndorsements.filter(
          (e) => e.recipientEmployeeId.toString() === empId
        );
        return scoreCandidateForProject(
          project,
          emp,
          empSkills,
          empEndorsements,
          overrideWeights
        );
      })
      .sort((a, b) => b.finalScore - a.finalScore);

    res.status(200).json({ status: 'ok', project, matches });
  } catch (error) {
    next(error);
  }
}

export async function updateProjectWeights(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { skill, experience, availability, roleAlignment, leadership } = req.body as Partial<IProjectWeights>;
    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, organizationId: auth.user.organizationId },
      {
        weights: {
          skill: Math.max(0, Number(skill ?? 40)),
          experience: Math.max(0, Number(experience ?? 20)),
          availability: Math.max(0, Number(availability ?? 15)),
          roleAlignment: Math.max(0, Number(roleAlignment ?? 15)),
          leadership: Math.max(0, Number(leadership ?? 10)),
        },
      },
      { new: true }
    );
    if (!project) {
      res.status(404).json({ status: 'error', message: 'Project not found' });
      return;
    }
    res.status(200).json({ status: 'ok', project });
  } catch (error) {
    next(error);
  }
}

export async function toggleShortlistCandidate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { employeeId, selected } = req.body as { employeeId?: string; selected?: boolean };
    if (!employeeId) {
      res.status(400).json({ status: 'error', message: 'employeeId is required' });
      return;
    }

    const empExists = await Employee.exists({
      _id: employeeId,
      organizationId: auth.user.organizationId,
    });
    if (!empExists) {
      res.status(404).json({ status: 'error', message: 'Employee not found in your organization' });
      return;
    }

    const updateOp = selected
      ? { $addToSet: { selectedCandidateIds: employeeId } }
      : { $pull: { selectedCandidateIds: employeeId } };

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, organizationId: auth.user.organizationId },
      updateOp,
      { new: true }
    );
    if (!project) {
      res.status(404).json({ status: 'error', message: 'Project not found' });
      return;
    }

    res.status(200).json({ status: 'ok', project });
  } catch (error) {
    next(error);
  }
}

export async function explainCandidateMatch(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const project = await Project.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });
    const employee = await Employee.findOne({
      _id: req.params.employeeId,
      organizationId: auth.user.organizationId,
    });

    if (!project || !employee) {
      res.status(404).json({ status: 'error', message: 'Project or employee not found' });
      return;
    }

    const [empSkills, empEndorsements] = await Promise.all([
      DiscoveredSkill.find({
        organizationId: auth.user.organizationId,
        employeeId: employee._id,
      }),
      PeerEndorsement.find({
        organizationId: auth.user.organizationId,
        recipientEmployeeId: employee._id,
        moderationStatus: 'approved',
      }),
    ]);

    const match = scoreCandidateForProject(project, employee, empSkills, empEndorsements);

    try {
      const explanation = await explainMatchWithGemini(project, match);
      res.status(200).json({ status: 'ok', explanation, match });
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

export async function naturalLanguageTalentSearch(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { query } = req.body as { query?: string };
    if (!query || query.trim().length < 4) {
      res.status(400).json({ status: 'error', message: 'Please enter a talent search query' });
      return;
    }

    let criteria;
    try {
      criteria = await parseNaturalLanguageSearchWithGemini(query.trim());
    } catch (aiErr) {
      if (aiErr instanceof GeminiServiceError) {
        res.status(aiErr.statusCode).json({ status: 'error', message: aiErr.message });
        return;
      }
      throw aiErr;
    }

    const dbFilter: Record<string, unknown> = { organizationId: auth.user.organizationId };
    if (criteria.availability) dbFilter.availabilityStatus = criteria.availability;
    if (criteria.department) {
      dbFilter.department = { $regex: criteria.department, $options: 'i' };
    }

    const [employees, allAiSkills] = await Promise.all([
      Employee.find(dbFilter),
      DiscoveredSkill.find({
        organizationId: auth.user.organizationId,
        status: { $nin: ['rejected', 'hidden'] },
      }),
    ]);

    const results = employees.filter((emp) => {
      if (criteria.minExperienceYears) {
        const yrs = estimateEmployeeExperienceYears(emp);
        if (yrs < criteria.minExperienceYears) return false;
      }

      if (criteria.skills.length > 0) {
        const empSkills = allAiSkills.filter(
          (s) => s.employeeId.toString() === emp._id.toString()
        );
        const searchable = [
          ...emp.declaredSkills.map((s) => s.name.toLowerCase()),
          ...empSkills.map((s) => s.skillName.toLowerCase()),
          ...empSkills.map((s) => (s.canonicalSkill || '').toLowerCase()),
          ...emp.projectHistory.flatMap((p) => p.technologies.map((t) => t.toLowerCase())),
        ];

        const hasAllOrAny = criteria.skills.every((reqSkill) => {
          const target = reqSkill.toLowerCase();
          return searchable.some((s) => s.includes(target));
        });
        if (!hasAllOrAny) return false;
      }

      return true;
    });

    res.status(200).json({
      status: 'ok',
      criteria,
      results,
    });
  } catch (error) {
    next(error);
  }
}

export async function getTeamRecommendation(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const project = await Project.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });
    if (!project) {
      res.status(404).json({ status: 'error', message: 'Project not found in your organization' });
      return;
    }

    const [employees, allAiSkills, allEndorsements, otherProjects] = await Promise.all([
      Employee.find({ organizationId: auth.user.organizationId }),
      DiscoveredSkill.find({ organizationId: auth.user.organizationId }),
      PeerEndorsement.find({
        organizationId: auth.user.organizationId,
        moderationStatus: 'approved',
      }),
      Project.find({ organizationId: auth.user.organizationId }),
    ]);

    const recommendation = buildTeamRecommendation(
      project,
      employees,
      allAiSkills,
      allEndorsements,
      otherProjects
    );

    res.status(200).json({
      status: 'ok',
      project,
      ...recommendation,
    });
  } catch (error) {
    next(error);
  }
}

export async function saveProposedTeam(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { name, memberIds, notes } = req.body as {
      name?: string;
      memberIds?: string[];
      notes?: string;
    };

    if (!name || name.trim().length < 2) {
      res.status(400).json({ status: 'error', message: 'Team proposal name is required' });
      return;
    }
    if (!Array.isArray(memberIds) || memberIds.length === 0) {
      res.status(400).json({ status: 'error', message: 'Select at least one team member' });
      return;
    }

    const project = await Project.findOne({
      _id: req.params.id,
      organizationId: auth.user.organizationId,
    });
    if (!project) {
      res.status(404).json({ status: 'error', message: 'Project not found in your organization' });
      return;
    }

    // Verify all memberIds belong to the same organization
    const validCount = await Employee.countDocuments({
      _id: { $in: memberIds },
      organizationId: auth.user.organizationId,
    });
    if (validCount !== memberIds.length) {
      res.status(400).json({
        status: 'error',
        message: 'One or more selected members do not belong to your organization',
      });
      return;
    }

    const proposedTeam = await ProposedTeam.create({
      organizationId: auth.user.organizationId,
      projectId: project._id,
      name: name.trim(),
      memberIds,
      notes: notes?.trim() || undefined,
      createdBy: auth.user._id,
      status: 'proposed',
    });

    res.status(201).json({ status: 'ok', proposedTeam });
  } catch (error) {
    next(error);
  }
}

export async function listProposedTeams(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const proposedTeams = await ProposedTeam.find({
      organizationId: auth.user.organizationId,
      projectId: req.params.id,
    })
      .populate('memberIds', 'fullName email department currentTitle availabilityStatus')
      .sort({ createdAt: -1 });

    res.status(200).json({ status: 'ok', proposedTeams });
  } catch (error) {
    next(error);
  }
}
