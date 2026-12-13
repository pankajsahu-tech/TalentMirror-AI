import { IDiscoveredSkill } from '../models/DiscoveredSkill';
import { IEmployee } from '../models/Employee';
import { IPeerEndorsement } from '../models/PeerEndorsement';
import { IProject, IProjectWeights } from '../models/Project';

export interface SkillMatchEvidence {
  requiredSkill: string;
  priority: 'must_have' | 'nice_to_have';
  matchedVia: 'declared_skill' | 'ai_discovered' | 'project_technology';
  evidenceSource: string;
  evidenceQuotation?: string;
}

export interface CandidateMatchResult {
  employeeId: string;
  fullName: string;
  email: string;
  department: string;
  currentTitle: string;
  availabilityStatus: string;
  estimatedExperienceYears: number;
  finalScore: number;
  subScores: {
    skillScore: number;
    experienceScore: number;
    availabilityScore: number;
    roleAlignmentScore: number;
    leadershipScore: number;
  };
  normalizedWeights: IProjectWeights;
  formulaBreakdown: string;
  matchedSkills: SkillMatchEvidence[];
  missingSkills: string[];
  isShortlisted: boolean;
}

const LEADERSHIP_KEYWORDS = [
  'lead',
  'manager',
  'director',
  'head',
  'principal',
  'architect',
  'mentor',
  'supervisor',
  'team lead',
  'tech lead',
];

export function estimateEmployeeExperienceYears(employee: IEmployee): number {
  let totalMonths = 0;
  for (const exp of employee.experience || []) {
    const startYear = parseInt(exp.startDate?.slice(0, 4) || '', 10);
    if (Number.isNaN(startYear)) continue;
    const endYear = exp.current
      ? new Date().getFullYear()
      : parseInt(exp.endDate?.slice(0, 4) || '', 10) || startYear + 1;
    const years = Math.max(0.5, endYear - startYear);
    totalMonths += years * 12;
  }

  if (totalMonths > 0) {
    return Number((totalMonths / 12).toFixed(1));
  }

  // Fallback: max yearsOfExperience declared in skills
  const maxSkillYears = Math.max(
    0,
    ...(employee.declaredSkills || []).map((s) => s.yearsOfExperience || 0)
  );
  return maxSkillYears;
}

function normalizeWeights(weights: IProjectWeights): IProjectWeights {
  const sum =
    weights.skill +
    weights.experience +
    weights.availability +
    weights.roleAlignment +
    weights.leadership;

  if (sum <= 0) {
    return { skill: 0.4, experience: 0.2, availability: 0.15, roleAlignment: 0.15, leadership: 0.1 };
  }

  return {
    skill: Number((weights.skill / sum).toFixed(4)),
    experience: Number((weights.experience / sum).toFixed(4)),
    availability: Number((weights.availability / sum).toFixed(4)),
    roleAlignment: Number((weights.roleAlignment / sum).toFixed(4)),
    leadership: Number((weights.leadership / sum).toFixed(4)),
  };
}

export function scoreCandidateForProject(
  project: IProject,
  employee: IEmployee,
  discoveredSkills: IDiscoveredSkill[],
  approvedEndorsements: IPeerEndorsement[],
  overrideWeights?: Partial<IProjectWeights>
): CandidateMatchResult {
  const rawWeights: IProjectWeights = {
    skill: overrideWeights?.skill ?? project.weights?.skill ?? 40,
    experience: overrideWeights?.experience ?? project.weights?.experience ?? 20,
    availability: overrideWeights?.availability ?? project.weights?.availability ?? 15,
    roleAlignment: overrideWeights?.roleAlignment ?? project.weights?.roleAlignment ?? 15,
    leadership: overrideWeights?.leadership ?? project.weights?.leadership ?? 10,
  };
  const normW = normalizeWeights(rawWeights);

  // 1. Skill Match Score (with explicit evidence)
  const matchedSkills: SkillMatchEvidence[] = [];
  const missingSkills: string[] = [];
  const activeAiSkills = discoveredSkills.filter(
    (s) => s.status !== 'rejected' && s.status !== 'hidden'
  );

  let totalWeight = 0;
  let matchedWeight = 0;

  for (const reqSkill of project.requiredSkills || []) {
    const reqLower = reqSkill.name.trim().toLowerCase();
    const w = reqSkill.priority === 'must_have' ? 2 : 1;
    totalWeight += w;

    const declaredHit = (employee.declaredSkills || []).find(
      (s) => s.name.toLowerCase() === reqLower || s.name.toLowerCase().includes(reqLower)
    );
    if (declaredHit) {
      matchedWeight += w;
      matchedSkills.push({
        requiredSkill: reqSkill.name,
        priority: reqSkill.priority,
        matchedVia: 'declared_skill',
        evidenceSource: `Declared Skill (${declaredHit.level})`,
      });
      continue;
    }

    const aiHit = activeAiSkills.find(
      (s) =>
        s.skillName.toLowerCase() === reqLower ||
        s.canonicalSkill?.toLowerCase() === reqLower ||
        s.skillName.toLowerCase().includes(reqLower)
    );
    if (aiHit) {
      matchedWeight += w;
      matchedSkills.push({
        requiredSkill: reqSkill.name,
        priority: reqSkill.priority,
        matchedVia: 'ai_discovered',
        evidenceSource: `${aiHit.sourceDocument} (${aiHit.status.replace('_', ' ')})`,
        evidenceQuotation: aiHit.evidenceQuotation,
      });
      continue;
    }

    const projHit = (employee.projectHistory || []).find((p) =>
      (p.technologies || []).some(
        (t) => t.toLowerCase() === reqLower || t.toLowerCase().includes(reqLower)
      )
    );
    if (projHit) {
      matchedWeight += w;
      matchedSkills.push({
        requiredSkill: reqSkill.name,
        priority: reqSkill.priority,
        matchedVia: 'project_technology',
        evidenceSource: `Project: ${projHit.name}`,
      });
      continue;
    }

    missingSkills.push(reqSkill.name);
  }

  const skillScore =
    totalWeight === 0 ? 100 : Math.round((matchedWeight / totalWeight) * 100);

  // 2. Experience Match Score
  const estimatedExperienceYears = estimateEmployeeExperienceYears(employee);
  const experienceScore =
    project.minExperienceYears <= 0
      ? 100
      : Math.min(100, Math.round((estimatedExperienceYears / project.minExperienceYears) * 100));

  // 3. Availability Score
  const avail = employee.availabilityStatus || 'available';
  let availabilityScore = 100;
  if (project.availabilityExpectation === 'full_time') {
    availabilityScore = avail === 'available' ? 100 : avail === 'partially_available' ? 60 : 20;
  } else if (project.availabilityExpectation === 'part_time') {
    availabilityScore = avail === 'available' ? 100 : avail === 'partially_available' ? 95 : 35;
  } else {
    availabilityScore = avail === 'available' ? 100 : avail === 'partially_available' ? 90 : 50;
  }

  // 4. Role Alignment Score
  const empContext = [
    employee.department,
    employee.currentTitle,
    ...(employee.careerInterests || []),
  ]
    .join(' ')
    .toLowerCase();
  const projectTokens = [project.targetDepartment || '', project.title, project.description]
    .join(' ')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4);
  const uniqueTokens = Array.from(new Set(projectTokens));
  let tokenHits = 0;
  for (const token of uniqueTokens) {
    if (empContext.includes(token)) tokenHits++;
  }
  const roleAlignmentScore =
    uniqueTokens.length === 0
      ? 70
      : Math.min(100, Math.max(30, Math.round((tokenHits / Math.min(uniqueTokens.length, 5)) * 100)));

  // 5. Leadership Score
  let leadershipScore = 100;
  if (project.leadershipRequired) {
    let signals = 0;
    const hasLeadershipAi = activeAiSkills.some((s) => s.category === 'leadership');
    if (hasLeadershipAi) signals += 45;

    const textToScan = [
      employee.currentTitle,
      ...(employee.experience || []).map((e) => `${e.title} ${e.description || ''}`),
      ...(employee.projectHistory || []).map((p) => p.role),
    ]
      .join(' ')
      .toLowerCase();
    if (LEADERSHIP_KEYWORDS.some((kw) => textToScan.includes(kw))) {
      signals += 35;
    }

    const leadershipEndorsements = approvedEndorsements.filter((e) =>
      e.skillName.toLowerCase().includes('lead') || e.skillName.toLowerCase().includes('mentor')
    );
    if (leadershipEndorsements.length > 0) signals += 20;

    leadershipScore = Math.min(100, Math.max(20, signals));
  }

  const finalScore = Number(
    (
      skillScore * normW.skill +
      experienceScore * normW.experience +
      availabilityScore * normW.availability +
      roleAlignmentScore * normW.roleAlignment +
      leadershipScore * normW.leadership
    ).toFixed(1)
  );

  const formulaBreakdown = `(${skillScore} × ${(normW.skill * 100).toFixed(0)}%) + (${experienceScore} × ${(
    normW.experience * 100
  ).toFixed(0)}%) + (${availabilityScore} × ${(normW.availability * 100).toFixed(
    0
  )}%) + (${roleAlignmentScore} × ${(normW.roleAlignment * 100).toFixed(0)}%) + (${leadershipScore} × ${(
    normW.leadership * 100
  ).toFixed(0)}%) = ${finalScore}`;

  const isShortlisted = (project.selectedCandidateIds || []).some(
    (id) => id.toString() === employee._id.toString()
  );

  return {
    employeeId: employee._id.toString(),
    fullName: employee.fullName,
    email: employee.email,
    department: employee.department,
    currentTitle: employee.currentTitle,
    availabilityStatus: avail,
    estimatedExperienceYears,
    finalScore,
    subScores: {
      skillScore,
      experienceScore,
      availabilityScore,
      roleAlignmentScore,
      leadershipScore,
    },
    normalizedWeights: normW,
    formulaBreakdown,
    matchedSkills,
    missingSkills,
    isShortlisted,
  };
}
