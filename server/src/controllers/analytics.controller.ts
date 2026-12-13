import { Type } from '@google/genai';
import { NextFunction, Request, Response } from 'express';
import { env } from '../config/env';
import { DiscoveredSkill } from '../models/DiscoveredSkill';
import { Employee } from '../models/Employee';
import { PeerEndorsement } from '../models/PeerEndorsement';
import { Project } from '../models/Project';
import { recordAuditLog } from '../services/auditService';
import { createGeminiClient, GeminiServiceError } from '../services/geminiDiscoveryService';

async function computeOrgWorkforceSnapshot(organizationId: Request['auth'] extends infer A ? A extends { user: { organizationId: infer O } } ? O : never : never) {
  const [employees, discoveredSkills, projects, endorsements] = await Promise.all([
    Employee.find({ organizationId }).lean(),
    DiscoveredSkill.find({ organizationId }).lean(),
    Project.find({ organizationId }).lean(),
    PeerEndorsement.find({ organizationId, moderationStatus: 'approved' }).lean(),
  ]);

  // Availability counts
  const availabilityCounts = { available: 0, partially_available: 0, allocated: 0 };
  const departmentMap = new Map<string, { department: string; headcount: number; skillCount: number }>();
  const skillFreq = new Map<string, number>();
  const careerInterestFreq = new Map<string, number>();
  const orgSkillSet = new Set<string>();

  for (const emp of employees) {
    const avail = emp.availabilityStatus || 'available';
    availabilityCounts[avail] = (availabilityCounts[avail] || 0) + 1;

    const dept = emp.department || 'Unassigned';
    const deptEntry = departmentMap.get(dept) || { department: dept, headcount: 0, skillCount: 0 };
    deptEntry.headcount += 1;
    deptEntry.skillCount += (emp.declaredSkills || []).length;
    departmentMap.set(dept, deptEntry);

    for (const sk of emp.declaredSkills || []) {
      const key = sk.name.trim();
      skillFreq.set(key, (skillFreq.get(key) || 0) + 1);
      orgSkillSet.add(key.toLowerCase());
    }
    for (const interest of emp.careerInterests || []) {
      const k = interest.trim();
      if (k) careerInterestFreq.set(k, (careerInterestFreq.get(k) || 0) + 1);
    }
  }

  // Verified & Hidden Talent distributions
  const hiddenCategoryMap = new Map<string, number>();
  const discoveryStatusMap = new Map<string, number>();
  let verifiedSkillsCount = 0;
  let hiddenTalentCount = 0;

  for (const ds of discoveredSkills) {
    discoveryStatusMap.set(ds.status, (discoveryStatusMap.get(ds.status) || 0) + 1);
    if (ds.status === 'hr_verified' || ds.status === 'employee_approved') {
      verifiedSkillsCount++;
      skillFreq.set(ds.skillName, (skillFreq.get(ds.skillName) || 0) + 1);
      orgSkillSet.add(ds.skillName.toLowerCase());
      if (ds.canonicalSkill) orgSkillSet.add(ds.canonicalSkill.toLowerCase());
    }
    if (ds.isHiddenFromTitle && ds.status !== 'rejected') {
      hiddenTalentCount++;
      hiddenCategoryMap.set(ds.category, (hiddenCategoryMap.get(ds.category) || 0) + 1);
    }
  }

  // Talent Utilization (allocations per employee)
  const allocationByEmp = new Map<string, number>();
  const shortlistByDept = new Map<string, number>();
  const empDeptById = new Map(employees.map((e) => [e._id.toString(), e.department || 'Unassigned']));

  const projectGapMap = new Map<string, number>();
  const mobilityOpportunities = projects
    .filter((p) => p.status !== 'completed')
    .map((p) => {
      for (const id of p.selectedCandidateIds || []) {
        const key = id.toString();
        allocationByEmp.set(key, (allocationByEmp.get(key) || 0) + 1);
        const dept = empDeptById.get(key);
        if (dept) shortlistByDept.set(dept, (shortlistByDept.get(dept) || 0) + 1);
      }
      for (const reqSk of p.requiredSkills || []) {
        if (!orgSkillSet.has(reqSk.name.toLowerCase())) {
          projectGapMap.set(reqSk.name, (projectGapMap.get(reqSk.name) || 0) + 1);
        }
      }
      return {
        projectId: p._id.toString(),
        title: p.title,
        teamSize: p.teamSize,
        shortlistedCount: (p.selectedCandidateIds || []).length,
        requiredSkillsCount: (p.requiredSkills || []).length,
      };
    });

  const utilizationBuckets = { unassigned: 0, singleProject: 0, multiProject: 0 };
  for (const emp of employees) {
    const count = allocationByEmp.get(emp._id.toString()) || 0;
    if (count === 0) utilizationBuckets.unassigned++;
    else if (count === 1) utilizationBuckets.singleProject++;
    else utilizationBuckets.multiProject++;
  }

  return {
    overview: {
      totalEmployees: employees.length,
      totalDeclaredSkills: employees.reduce((sum, e) => sum + (e.declaredSkills || []).length, 0),
      totalDiscoveredSkills: discoveredSkills.length,
      verifiedSkillsCount,
      hiddenTalentCount,
      openProjectsCount: mobilityOpportunities.length,
      approvedEndorsementsCount: endorsements.length,
    },
    verifiedSkillDistribution: Array.from(skillFreq.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10),
    hiddenTalentDistribution: Array.from(hiddenCategoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    })),
    departmentSkillMap: Array.from(departmentMap.values()),
    availabilityDistribution: [
      { name: 'Available', value: availabilityCounts.available },
      { name: 'Partially Available', value: availabilityCounts.partially_available },
      { name: 'Allocated', value: availabilityCounts.allocated },
    ],
    mobilityOpportunities,
    projectSkillGaps: Array.from(projectGapMap.entries()).map(([skill, projectCount]) => ({
      skill,
      projectCount,
    })),
    utilizationIndicators: [
      { bucket: '0 Projects', count: utilizationBuckets.unassigned },
      { bucket: '1 Project', count: utilizationBuckets.singleProject },
      { bucket: '2+ Projects', count: utilizationBuckets.multiProject },
    ],
    careerDevelopmentTrends: Array.from(careerInterestFreq.entries())
      .map(([interest, count]) => ({ interest, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    fairnessMonitoring: Array.from(departmentMap.values()).map((d) => ({
      department: d.department,
      headcount: d.headcount,
      shortlistedCount: shortlistByDept.get(d.department) || 0,
    })),
    discoveryFunnel: Array.from(discoveryStatusMap.entries()).map(([status, count]) => ({
      status,
      count,
    })),
  };
}

export async function getWorkforceAnalytics(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const snapshot = await computeOrgWorkforceSnapshot(auth.user.organizationId);

    await recordAuditLog({
      organizationId: auth.user.organizationId,
      actorUserId: auth.user._id,
      actorName: auth.user.fullName,
      actorRole: auth.user.role,
      action: 'VIEW_WORKFORCE_ANALYTICS',
      details: `Viewed analytics (${snapshot.overview.totalEmployees} employees)`,
    });

    res.status(200).json({ status: 'ok', analytics: snapshot });
  } catch (error) {
    next(error);
  }
}

export async function askWorkforceCopilot(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const auth = req.auth!;
    const { question } = req.body as { question?: string };
    if (!question || question.trim().length < 3) {
      res.status(400).json({ status: 'error', message: 'Please enter a question for the Copilot' });
      return;
    }

    const snapshot = await computeOrgWorkforceSnapshot(auth.user.organizationId);

    await recordAuditLog({
      organizationId: auth.user.organizationId,
      actorUserId: auth.user._id,
      actorName: auth.user.fullName,
      actorRole: auth.user.role,
      action: 'ASK_WORKFORCE_COPILOT',
      details: question.trim().slice(0, 200),
    });

    try {
      const aiClient = createGeminiClient();
      const prompt = `
You are the TalentMirror AI Workforce Copilot for authorized HR leaders of ${auth.organization.name}.
Answer the HR user's question using ONLY the verified organizational database snapshot below.

STRICT RULES:
1. NEVER invent, guess, or extrapolate workforce statistics not present in the snapshot.
2. If the stored data is insufficient to answer part or all of the question, explicitly state that limitation.
3. Keep the answer concise, factual, and grounded in exact numbers from the snapshot.

ORGANIZATIONAL SNAPSHOT (JSON):
${JSON.stringify(snapshot, null, 2)}

HR QUESTION: "${question.trim()}"
`.trim();

      const response = await aiClient.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
        config: { temperature: 0.1 },
      });

      res.status(200).json({
        status: 'ok',
        answer: response.text?.trim() || 'No response generated.',
        snapshotSummary: snapshot.overview,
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

export async function getMyCareerDashboard(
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
      res.status(200).json({ status: 'ok', career: null });
      return;
    }

    const [aiSkills, openProjects, endorsements] = await Promise.all([
      DiscoveredSkill.find({
        organizationId: auth.user.organizationId,
        employeeId: me._id,
        status: { $nin: ['rejected', 'hidden'] },
      }),
      Project.find({
        organizationId: auth.user.organizationId,
        status: { $ne: 'completed' },
      }),
      PeerEndorsement.find({
        organizationId: auth.user.organizationId,
        recipientEmployeeId: me._id,
        moderationStatus: 'approved',
        visibility: 'recipient_and_hr',
      }),
    ]);

    const mySkillSet = new Set<string>([
      ...(me.declaredSkills || []).map((s) => s.name.toLowerCase()),
      ...aiSkills.map((s) => s.skillName.toLowerCase()),
      ...aiSkills.map((s) => (s.canonicalSkill || '').toLowerCase()).filter(Boolean),
    ]);

    const skillGapSet = new Set<string>();
    const internalOpportunities = openProjects.map((proj) => {
      const reqNames = (proj.requiredSkills || []).map((s) => s.name);
      const matched = reqNames.filter((n) => mySkillSet.has(n.toLowerCase()));
      const missing = reqNames.filter((n) => !mySkillSet.has(n.toLowerCase()));
      missing.forEach((m) => skillGapSet.add(m));

      return {
        projectId: proj._id.toString(),
        title: proj.title,
        duration: proj.duration,
        matchedSkills: matched,
        missingSkills: missing,
      };
    });

    const endorsedSkillsCount = new Map<string, number>();
    for (const end of endorsements) {
      endorsedSkillsCount.set(
        end.skillName,
        (endorsedSkillsCount.get(end.skillName) || 0) + 1
      );
    }

    res.status(200).json({
      status: 'ok',
      career: {
        declaredSkills: me.declaredSkills || [],
        aiDiscoveredSkills: aiSkills,
        careerInterests: me.careerInterests || [],
        skillGaps: Array.from(skillGapSet),
        internalOpportunities,
        peerGrowthInsights: {
          approvedCount: endorsements.length,
          topEndorsedSkills: Array.from(endorsedSkillsCount.entries()).map(([skill, count]) => ({
            skill,
            count,
          })),
        },
        consentSettings: me.consentSettings,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function generateMyCareerRecommendations(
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

    if (me.consentSettings?.allowAiDiscovery === false) {
      res.status(403).json({
        status: 'error',
        message: 'AI Career Recommendations are paused by your Privacy & Consent settings.',
      });
      return;
    }

    const [aiSkills, openProjects] = await Promise.all([
      DiscoveredSkill.find({
        organizationId: auth.user.organizationId,
        employeeId: me._id,
        status: { $nin: ['rejected', 'hidden'] },
      }),
      Project.find({
        organizationId: auth.user.organizationId,
        status: { $ne: 'completed' },
      }),
    ]);

    try {
      const aiClient = createGeminiClient();
      const prompt = `
Generate personalized, grounded career development recommendations for ${me.fullName} (${me.currentTitle}, ${me.department}).
Use ONLY the employee's actual stored profile, skills, career interests, and open internal projects below. Never invent skills or achievements.

ACTUAL EMPLOYEE DATA:
- Declared Skills: ${me.declaredSkills.map((s) => `${s.name} (${s.level})`).join(', ') || 'None'}
- AI-Discovered Skills: ${aiSkills.map((s) => `${s.skillName} [${s.category}]`).join(', ') || 'None'}
- Career Interests: ${me.careerInterests.join(', ') || 'None specified'}
- Open Internal Projects: ${openProjects.map((p) => `${p.title} (needs ${p.requiredSkills.map((s) => s.name).join(', ')})`).join('; ') || 'None'}
`.trim();

      const response = await aiClient.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
        config: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              careerPaths: { type: Type.ARRAY, items: { type: Type.STRING } },
              learningSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              nextActionableStep: { type: Type.STRING },
            },
            required: ['careerPaths', 'learningSuggestions', 'nextActionableStep'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}') as {
        careerPaths?: string[];
        learningSuggestions?: string[];
        nextActionableStep?: string;
      };

      res.status(200).json({
        status: 'ok',
        recommendations: {
          careerPaths: parsed.careerPaths || [],
          learningSuggestions: parsed.learningSuggestions || [],
          nextActionableStep: parsed.nextActionableStep || '',
        },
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
