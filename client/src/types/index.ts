export type UserRole = 'hr_admin' | 'employee';
export type UserStatus = 'active' | 'invited' | 'disabled';

export interface Organization {
  _id: string;
  name: string;
  slug: string;
  industry?: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface User {
  _id: string;
  organizationId: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  lastLoginAt?: string;
  createdAt: string;
}

export interface DeclaredSkill {
  name: string;
  level: 'beginner' | 'intermediate' | 'advanced' | 'expert';
  yearsOfExperience?: number;
}

export interface ExperienceItem {
  company: string;
  title: string;
  startDate: string;
  endDate?: string;
  current: boolean;
  description?: string;
}

export interface EducationItem {
  institution: string;
  degree: string;
  fieldOfStudy?: string;
  graduationYear?: string;
}

export interface CertificationItem {
  name: string;
  issuer: string;
  issueDate?: string;
  credentialId?: string;
}

export interface ProjectItem {
  name: string;
  role: string;
  summary: string;
  technologies: string[];
  duration?: string;
}

export interface Employee {
  _id: string;
  organizationId: string;
  userId?: string;
  fullName: string;
  email: string;
  department: string;
  currentTitle: string;
  location?: string;
  phone?: string;
  linkedInUrl?: string;
  bio?: string;
  declaredSkills: DeclaredSkill[];
  experience: ExperienceItem[];
  education: EducationItem[];
  certifications: CertificationItem[];
  projectHistory: ProjectItem[];
  careerInterests: string[];
  availabilityStatus?: 'available' | 'partially_available' | 'allocated';
  consentSettings?: {
    allowAiDiscovery: boolean;
    allowInternalMobilityMatching: boolean;
    allowPeerAnalytics: boolean;
    updatedAt?: string;
  };
  onboardingStatus: 'invited' | 'active' | 'imported';
  source: 'invite' | 'manual' | 'csv_import' | 'resume_upload';
  lastDiscoveryStatus?: 'idle' | 'processing' | 'completed' | 'failed';
  lastDiscoveryError?: string;
  lastDiscoveryAt?: string;
  joinedAt?: string;
  createdAt: string;
}

export type DiscoveredSkillCategory =
  | 'technical'
  | 'soft'
  | 'transferable'
  | 'domain'
  | 'leadership'
  | 'project';

export type DiscoveredSkillStatus =
  | 'ai_discovered'
  | 'needs_validation'
  | 'employee_approved'
  | 'hr_verified'
  | 'hidden'
  | 'rejected';

export interface DiscoveredSkill {
  _id: string;
  organizationId: string;
  employeeId: string;
  skillName: string;
  canonicalSkill?: string;
  similarityScore?: number;
  category: DiscoveredSkillCategory;
  confidence: number;
  evidenceQuotation: string;
  sourceDocument: string;
  lastUsedDate?: string;
  isHiddenFromTitle: boolean;
  status: DiscoveredSkillStatus;
  createdAt: string;
}

export type EndorsementVisibility = 'recipient_and_hr' | 'hr_only';
export type ModerationStatus = 'approved' | 'flagged' | 'rejected';

export interface ColleagueOption {
  _id: string;
  fullName: string;
  department: string;
  currentTitle: string;
}

export interface PeerEndorsement {
  _id: string;
  organizationId: string;
  giverEmployeeId: string;
  recipientEmployeeId: string;
  giverName: string;
  recipientName: string;
  skillName: string;
  context: string;
  growthSuggestion?: string;
  visibility: EndorsementVisibility;
  sharedProjects: string[];
  fraudFlags: string[];
  moderationStatus: ModerationStatus;
  moderationNote?: string;
  createdAt: string;
}

export interface EndorsementAnalytics {
  total: number;
  statusCounts: {
    approved: number;
    flagged: number;
    rejected: number;
  };
  flagBreakdown: Array<{ flag: string; count: number }>;
  topSkills: Array<{ skillName: string; count: number }>;
}

export interface FeedbackThemeSummary {
  recurringStrengthThemes: string[];
  constructiveGrowthThemes: string[];
  overallSummary: string;
}

export interface ProjectWeights {
  skill: number;
  experience: number;
  availability: number;
  roleAlignment: number;
  leadership: number;
}

export interface ProjectRequiredSkill {
  name: string;
  priority: 'must_have' | 'nice_to_have';
  minYears?: number;
}

export interface Project {
  _id: string;
  organizationId: string;
  title: string;
  description: string;
  targetDepartment?: string;
  requiredSkills: ProjectRequiredSkill[];
  minExperienceYears: number;
  duration: string;
  teamSize: number;
  availabilityExpectation: 'full_time' | 'part_time' | 'flexible';
  leadershipRequired: boolean;
  leadershipDetails?: string;
  weights: ProjectWeights;
  selectedCandidateIds: string[];
  status: 'draft' | 'confirmed' | 'active' | 'completed';
  createdAt: string;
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
  normalizedWeights: ProjectWeights;
  formulaBreakdown: string;
  matchedSkills: Array<{
    requiredSkill: string;
    priority: 'must_have' | 'nice_to_have';
    matchedVia: string;
    evidenceSource: string;
    evidenceQuotation?: string;
  }>;
  missingSkills: string[];
  isShortlisted: boolean;
}

export interface ValidatedSearchCriteria {
  skills: string[];
  minExperienceYears?: number;
  availability?: 'available' | 'partially_available';
  department?: string;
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
  learningResources: Array<{
    skill: string;
    resourceTitle: string;
    provider: string;
    url: string;
  }>;
  developmentTimeEstimate: string;
  hasSufficientEvidenceForEstimate: boolean;
}

export interface TeamRecommendationResponse {
  project: Project;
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

export interface ProposedTeam {
  _id: string;
  projectId: string;
  name: string;
  notes?: string;
  memberIds: Array<{
    _id: string;
    fullName: string;
    email: string;
    department: string;
    currentTitle: string;
    availabilityStatus: string;
  }>;
  createdAt: string;
}

export interface WorkforceAnalytics {
  overview: {
    totalEmployees: number;
    totalDeclaredSkills: number;
    totalDiscoveredSkills: number;
    verifiedSkillsCount: number;
    hiddenTalentCount: number;
    openProjectsCount: number;
    approvedEndorsementsCount: number;
  };
  verifiedSkillDistribution: Array<{ name: string; count: number }>;
  hiddenTalentDistribution: Array<{ category: string; count: number }>;
  departmentSkillMap: Array<{ department: string; headcount: number; skillCount: number }>;
  availabilityDistribution: Array<{ name: string; value: number }>;
  mobilityOpportunities: Array<{
    projectId: string;
    title: string;
    teamSize: number;
    shortlistedCount: number;
    requiredSkillsCount: number;
  }>;
  projectSkillGaps: Array<{ skill: string; projectCount: number }>;
  utilizationIndicators: Array<{ bucket: string; count: number }>;
  careerDevelopmentTrends: Array<{ interest: string; count: number }>;
  fairnessMonitoring: Array<{ department: string; headcount: number; shortlistedCount: number }>;
}

export interface CareerDashboardData {
  declaredSkills: DeclaredSkill[];
  aiDiscoveredSkills: DiscoveredSkill[];
  careerInterests: string[];
  skillGaps: string[];
  internalOpportunities: Array<{
    projectId: string;
    title: string;
    duration: string;
    matchedSkills: string[];
    missingSkills: string[];
  }>;
  peerGrowthInsights: {
    approvedCount: number;
    topEndorsedSkills: Array<{ skill: string; count: number }>;
  };
  consentSettings?: {
    allowAiDiscovery: boolean;
    allowInternalMobilityMatching: boolean;
    allowPeerAnalytics: boolean;
    updatedAt?: string;
  };
}

export interface AuditLogEntry {
  _id: string;
  actorName: string;
  actorRole: 'hr_admin' | 'employee';
  action: string;
  details?: string;
  createdAt: string;
}

export interface DocumentRecord {
  _id: string;
  organizationId: string;
  employeeId?: string;
  uploadedBy: string;
  originalName: string;
  fileExtension: '.pdf' | '.docx' | '.txt';
  sizeBytes: number;
  checksumSha256: string;
  processingStatus: 'uploaded' | 'processing' | 'processed' | 'failed';
  reviewStatus: 'pending_review' | 'confirmed' | 'rejected';
  extractedProfile?: {
    fullName?: string;
    email?: string;
    phone?: string;
    summary?: string;
    detectedKeywords: string[];
  };
  errorMessage?: string;
  createdAt: string;
}

export interface DocumentUploadResponse {
  status: 'ok' | 'error';
  uploaded: DocumentRecord[];
  duplicates: Array<{ fileName: string; reason: string }>;
  failed: Array<{ fileName: string; reason: string }>;
}

export interface BulkImportResponse {
  status: 'ok';
  totalRows: number;
  createdCount: number;
  skippedDuplicates: Array<{ row: number; email: string; reason: string }>;
  rowErrors: Array<{ row: number; reason: string }>;
  created: Employee[];
}

export interface AuthResponse {
  status: 'ok';
  token: string;
  user: User;
  organization: Organization;
  employee?: Employee | null;
}

export interface CurrentUserResponse {
  status: 'ok';
  user: User;
  organization: Organization;
  employee: Employee | null;
}

export interface InviteEmployeeResponse {
  status: 'ok';
  employee: Employee;
  inviteUrl: string;
  inviteToken: string;
}

export interface SystemHealthResponse {
  status: 'ok' | 'error';
  service: string;
  phase: number;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    state: 'connected' | 'disconnected' | 'connecting' | 'disconnecting' | 'unknown';
    readyState: number;
    database: string | null;
  };
  aiEngine: {
    provider: string;
    configured: boolean;
  };
}
