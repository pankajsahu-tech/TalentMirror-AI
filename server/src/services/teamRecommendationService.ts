import { IDiscoveredSkill } from '../models/DiscoveredSkill';
import { IEmployee } from '../models/Employee';
import { IPeerEndorsement } from '../models/PeerEndorsement';
import { IProject } from '../models/Project';
import { CandidateMatchResult, scoreCandidateForProject } from './matchingEngineService';

export interface LearningResourceItem {
  skill: string;
  resourceTitle: string;
  provider: string;
  url: string;
}

export interface TeamMemberContribution {
  employeeId: string;
  fullName: string;
  email: string;
  department: string;
  currentTitle: string;
  availabilityStatus: string;
  existingAllocations: number;
  availabilityConflict: string | null;
  individualMatchScore: number;
  leadershipScore: number;
  newlyCoveredSkills: string[];
  allMatchedSkills: string[];
}

export interface AlmostFitRecommendation {
  employeeId: string;
  fullName: string;
  currentTitle: string;
  department: string;
  individualMatchScore: number;
  matchedSkills: string[];
  missingSkills: string[];
  whyAlmostSuitable: string;
  learningResources: LearningResourceItem[];
  developmentTimeEstimate: string;
  hasSufficientEvidenceForEstimate: boolean;
}

export interface TeamRecommendationResult {
  recommendedTeam: TeamMemberContribution[];
  alternativeCandidates: TeamMemberContribution[];
  almostFitCandidates: AlmostFitRecommendation[];
  coveredSkills: string[];
  missingSkills: string[];
  skillCoveragePct: number;
  availabilityConflicts: Array<{ employeeId: string; fullName: string; reason: string }>;
  algorithmMetadata: {
    name: string;
    limitations: string;
  };
}

const LEARNING_CATALOG: Array<{ keywords: string[]; title: string; provider: string; url: string }> = [
  {
    keywords: ['typescript', 'ts'],
    title: 'TypeScript Official Handbook',
    provider: 'TypeScript Docs',
    url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
  },
  {
    keywords: ['react', 'frontend'],
    title: 'React Official Learn Guide',
    provider: 'react.dev',
    url: 'https://react.dev/learn',
  },
  {
    keywords: ['node', 'express'],
    title: 'Node.js & Express Architecture Guide',
    provider: 'Node.js Docs',
    url: 'https://nodejs.org/en/learn',
  },
  {
    keywords: ['sql', 'database', 'postgres', 'mysql'],
    title: 'Interactive SQL & Query Optimization',
    provider: 'SQLBolt',
    url: 'https://sqlbolt.com/',
  },
  {
    keywords: ['mongodb', 'nosql'],
    title: 'MongoDB University Data Modeling',
    provider: 'MongoDB University',
    url: 'https://learn.mongodb.com/',
  },
  {
    keywords: ['python'],
    title: 'Official Python Tutorial',
    provider: 'python.org',
    url: 'https://docs.python.org/3/tutorial/',
  },
  {
    keywords: ['kubernetes', 'k8s', 'docker', 'devops', 'cloud', 'aws'],
    title: 'Kubernetes & Cloud Native Fundamentals',
    provider: 'Kubernetes Docs',
    url: 'https://kubernetes.io/docs/tutorials/',
  },
  {
    keywords: ['leadership', 'management', 'agile', 'scrum'],
    title: 'Engineering Leadership & Agile Delivery',
    provider: 'Atlassian Agile Coach',
    url: 'https://www.atlassian.com/agile',
  },
];

function getLearningResourceForSkill(skill: string): LearningResourceItem {
  const lower = skill.toLowerCase();
  const match = LEARNING_CATALOG.find((entry) =>
    entry.keywords.some((kw) => lower.includes(kw))
  );
  if (match) {
    return {
      skill,
      resourceTitle: match.title,
      provider: match.provider,
      url: match.url,
    };
  }
  return {
    skill,
    resourceTitle: `Applied ${skill} Foundations & Practice`,
    provider: 'Internal L&D Curriculum',
    url: 'https://roadmap.sh/',
  };
}

function getAvailabilityConflict(
  employee: IEmployee,
  existingAllocations: number,
  expectation: IProject['availabilityExpectation']
): string | null {
  if (employee.availabilityStatus === 'allocated') {
    return `Marked as allocated (${existingAllocations} active project(s))`;
  }
  if (employee.availabilityStatus === 'partially_available' && expectation === 'full_time') {
    return 'Partially available while project expects full-time commitment';
  }
  if (existingAllocations >= 2) {
    return `Already shortlisted/allocated on ${existingAllocations} other project(s)`;
  }
  return null;
}

export function buildTeamRecommendation(
  project: IProject,
  employees: IEmployee[],
  allAiSkills: IDiscoveredSkill[],
  allEndorsements: IPeerEndorsement[],
  otherProjects: IProject[]
): TeamRecommendationResult {
  const allocationCounts = new Map<string, number>();
  for (const other of otherProjects) {
    if (other._id.toString() === project._id.toString()) continue;
    if (other.status === 'completed') continue;
    for (const empId of other.selectedCandidateIds || []) {
      const key = empId.toString();
      allocationCounts.set(key, (allocationCounts.get(key) || 0) + 1);
    }
  }

  const employeeById = new Map<string, IEmployee>();
  const matchById = new Map<string, CandidateMatchResult>();

  for (const emp of employees) {
    const empId = emp._id.toString();
    employeeById.set(empId, emp);
    const empSkills = allAiSkills.filter((s) => s.employeeId.toString() === empId);
    const empEndorsements = allEndorsements.filter(
      (e) => e.recipientEmployeeId.toString() === empId
    );
    matchById.set(empId, scoreCandidateForProject(project, emp, empSkills, empEndorsements));
  }

  const requiredSkills = project.requiredSkills || [];
  const uncovered = new Set(requiredSkills.map((s) => s.name));
  const priorityMap = new Map(requiredSkills.map((s) => [s.name, s.priority]));

  const selectedIds = new Set<string>();
  const recommendedTeam: TeamMemberContribution[] = [];
  let teamHasLeader = !project.leadershipRequired;

  const targetSize = Math.min(Math.max(1, project.teamSize || 1), employees.length);

  // Greedy weighted set-cover loop
  for (let step = 0; step < targetSize; step++) {
    let bestId: string | null = null;
    let bestUtility = -Infinity;
    let bestNewlyCovered: string[] = [];

    for (const emp of employees) {
      const empId = emp._id.toString();
      if (selectedIds.has(empId)) continue;

      const match = matchById.get(empId)!;
      const existingAllocations = allocationCounts.get(empId) || 0;
      const conflict = getAvailabilityConflict(
        emp,
        existingAllocations,
        project.availabilityExpectation
      );

      const newlyCovered = match.matchedSkills
        .map((m) => m.requiredSkill)
        .filter((skillName) => uncovered.has(skillName));

      const marginalSkillGain = newlyCovered.reduce(
        (sum, name) => sum + (priorityMap.get(name) === 'must_have' ? 30 : 18),
        0
      );

      const leadershipBonus =
        !teamHasLeader && match.subScores.leadershipScore >= 70 ? 25 : 0;
      const availabilityPenalty = conflict ? -22 : 0;

      const utility =
        marginalSkillGain +
        match.finalScore * 0.45 +
        leadershipBonus +
        availabilityPenalty;

      if (utility > bestUtility) {
        bestUtility = utility;
        bestId = empId;
        bestNewlyCovered = newlyCovered;
      }
    }

    if (!bestId) break;

    selectedIds.add(bestId);
    for (const s of bestNewlyCovered) {
      uncovered.delete(s);
    }

    const chosenEmp = employeeById.get(bestId)!;
    const chosenMatch = matchById.get(bestId)!;
    const existingAllocations = allocationCounts.get(bestId) || 0;
    const conflict = getAvailabilityConflict(
      chosenEmp,
      existingAllocations,
      project.availabilityExpectation
    );

    if (chosenMatch.subScores.leadershipScore >= 70) {
      teamHasLeader = true;
    }

    recommendedTeam.push({
      employeeId: bestId,
      fullName: chosenEmp.fullName,
      email: chosenEmp.email,
      department: chosenEmp.department,
      currentTitle: chosenEmp.currentTitle,
      availabilityStatus: chosenEmp.availabilityStatus || 'available',
      existingAllocations,
      availabilityConflict: conflict,
      individualMatchScore: chosenMatch.finalScore,
      leadershipScore: chosenMatch.subScores.leadershipScore,
      newlyCoveredSkills: bestNewlyCovered,
      allMatchedSkills: chosenMatch.matchedSkills.map((m) => m.requiredSkill),
    });
  }

  // Alternative candidates (remaining org employees sorted by individual score)
  const alternativeCandidates: TeamMemberContribution[] = employees
    .filter((e) => !selectedIds.has(e._id.toString()))
    .map((emp) => {
      const empId = emp._id.toString();
      const match = matchById.get(empId)!;
      const existingAllocations = allocationCounts.get(empId) || 0;
      return {
        employeeId: empId,
        fullName: emp.fullName,
        email: emp.email,
        department: emp.department,
        currentTitle: emp.currentTitle,
        availabilityStatus: emp.availabilityStatus || 'available',
        existingAllocations,
        availabilityConflict: getAvailabilityConflict(
          emp,
          existingAllocations,
          project.availabilityExpectation
        ),
        individualMatchScore: match.finalScore,
        leadershipScore: match.subScores.leadershipScore,
        newlyCoveredSkills: match.matchedSkills
          .map((m) => m.requiredSkill)
          .filter((s) => uncovered.has(s)),
        allMatchedSkills: match.matchedSkills.map((m) => m.requiredSkill),
      };
    })
    .sort((a, b) => b.individualMatchScore - a.individualMatchScore);

  // Almost-Fit Engine: close candidates who have gaps or availability constraints
  const almostFitCandidates: AlmostFitRecommendation[] = employees
    .map((emp) => {
      const empId = emp._id.toString();
      const match = matchById.get(empId)!;
      return { emp, match };
    })
    .filter(
      ({ match }) =>
        match.missingSkills.length > 0 &&
        (match.matchedSkills.length > 0 || match.finalScore >= 35)
    )
    .sort((a, b) => b.match.finalScore - a.match.finalScore)
    .slice(0, 6)
    .map(({ emp, match }) => {
      const matchedNames = match.matchedSkills.map((m) => m.requiredSkill);
      const hasSufficientEvidence =
        match.estimatedExperienceYears >= 1 ||
        matchedNames.length >= 1 ||
        (emp.declaredSkills || []).length >= 2;

      const missingCount = match.missingSkills.length;
      const developmentTimeEstimate = !hasSufficientEvidence
        ? 'Insufficient evidence to estimate upskilling time.'
        : missingCount === 1
        ? `2–4 weeks (adjacent foundation verified: ${matchedNames.length} matched skill(s), ${match.estimatedExperienceYears} yrs exp)`
        : `${missingCount * 2}–${missingCount * 4} weeks (based on ${matchedNames.length} matched skill(s) and ${match.estimatedExperienceYears} yrs exp)`;

      const whyAlmostSuitable =
        matchedNames.length > 0
          ? `Covers ${matchedNames.length}/${requiredSkills.length} required skills (${matchedNames.join(
              ', '
            )}) with ${match.estimatedExperienceYears} yrs experience; needs ${match.missingSkills.join(
              ', '
            )}.`
          : `Has ${match.estimatedExperienceYears} yrs experience and ${match.subScores.roleAlignmentScore}% role alignment, but needs ${match.missingSkills.join(
              ', '
            )}.`;

      return {
        employeeId: emp._id.toString(),
        fullName: emp.fullName,
        currentTitle: emp.currentTitle,
        department: emp.department,
        individualMatchScore: match.finalScore,
        matchedSkills: matchedNames,
        missingSkills: match.missingSkills,
        whyAlmostSuitable,
        learningResources: match.missingSkills.map(getLearningResourceForSkill),
        developmentTimeEstimate,
        hasSufficientEvidenceForEstimate: hasSufficientEvidence,
      };
    });

  const coveredSkills = requiredSkills
    .map((s) => s.name)
    .filter((name) => !uncovered.has(name));
  const missingSkills = Array.from(uncovered);
  const skillCoveragePct =
    requiredSkills.length === 0
      ? 100
      : Math.round((coveredSkills.length / requiredSkills.length) * 100);

  const availabilityConflicts = recommendedTeam
    .filter((m) => m.availabilityConflict !== null)
    .map((m) => ({
      employeeId: m.employeeId,
      fullName: m.fullName,
      reason: m.availabilityConflict!,
    }));

  return {
    recommendedTeam,
    alternativeCandidates,
    almostFitCandidates,
    coveredSkills,
    missingSkills,
    skillCoveragePct,
    availabilityConflicts,
    algorithmMetadata: {
      name: 'Greedy Weighted Set-Cover',
      limitations:
        'Greedy selection optimizes marginal skill coverage step-by-step. It may miss globally optimal multi-person combinations, does not model interpersonal team dynamics, and never auto-assigns employees.',
    },
  };
}
