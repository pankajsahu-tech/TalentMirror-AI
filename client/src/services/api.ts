import {
  AuditLogEntry,
  AuthResponse,
  BulkImportResponse,
  CandidateMatchResult,
  CareerDashboardData,
  CertificationItem,
  ColleagueOption,
  CurrentUserResponse,
  DeclaredSkill,
  DiscoveredSkill,
  DiscoveredSkillStatus,
  DocumentRecord,
  DocumentUploadResponse,
  EducationItem,
  Employee,
  EndorsementAnalytics,
  EndorsementVisibility,
  ExperienceItem,
  FeedbackThemeSummary,
  InviteEmployeeResponse,
  PeerEndorsement,
  Project,
  ProjectRequiredSkill,
  ProjectWeights,
  ProjectItem,
  ProposedTeam,
  SystemHealthResponse,
  TeamRecommendationResponse,
  ValidatedSearchCriteria,
  WorkforceAnalytics,
} from '../types';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = (await response.json().catch(() => ({}))) as { message?: string } & T;

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export async function fetchSystemHealth(signal?: AbortSignal): Promise<SystemHealthResponse> {
  return request<SystemHealthResponse>('/health', { method: 'GET', signal });
}

export async function registerOrganizationApi(payload: {
  organizationName: string;
  industry?: string;
  fullName: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function loginApi(payload: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function logoutApi(): Promise<void> {
  await request<{ status: 'ok' }>('/auth/logout', { method: 'POST' });
}

export async function fetchCurrentUserApi(): Promise<CurrentUserResponse> {
  return request<CurrentUserResponse>('/auth/me', { method: 'GET' });
}

export async function acceptInviteApi(payload: {
  token: string;
  password: string;
  fullName?: string;
}): Promise<AuthResponse> {
  return request<AuthResponse>('/auth/accept-invite', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function inviteEmployeeApi(payload: {
  fullName: string;
  email: string;
  department: string;
  currentTitle: string;
  location?: string;
}): Promise<InviteEmployeeResponse> {
  return request<InviteEmployeeResponse>('/employees/invite', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createEmployeeDirectApi(payload: {
  fullName: string;
  email: string;
  department: string;
  currentTitle: string;
  location?: string;
  phone?: string;
  bio?: string;
}): Promise<{ employee: Employee }> {
  return request<{ status: 'ok'; employee: Employee }>('/employees', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateEmployeeByHrApi(
  id: string,
  payload: {
    fullName?: string;
    department?: string;
    currentTitle?: string;
    location?: string;
    phone?: string;
    bio?: string;
  }
): Promise<{ employee: Employee }> {
  return request<{ status: 'ok'; employee: Employee }>(`/employees/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchOrganizationEmployeesApi(): Promise<{ employees: Employee[] }> {
  return request<{ status: 'ok'; employees: Employee[] }>('/employees', { method: 'GET' });
}

export async function bulkImportEmployeesApi(file: File): Promise<BulkImportResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE}/employees/bulk-import`, {
    method: 'POST',
    credentials: 'include',
    body: formData,
  });

  const data = (await response.json().catch(() => ({}))) as { message?: string } & BulkImportResponse;
  if (!response.ok) {
    throw new Error(data.message || `Bulk import failed (${response.status})`);
  }
  return data;
}

export async function fetchMyEmployeeProfileApi(): Promise<{ employee: Employee | null }> {
  return request<{ status: 'ok'; employee: Employee | null }>('/employees/me', { method: 'GET' });
}

export async function createMyEmployeeProfileApi(payload: {
  department: string;
  currentTitle: string;
  location?: string;
  bio?: string;
}): Promise<{ employee: Employee }> {
  return request<{ status: 'ok'; employee: Employee }>('/employees/me', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateMyEmployeeProfileApi(payload: {
  fullName?: string;
  department?: string;
  currentTitle?: string;
  location?: string;
  phone?: string;
  linkedInUrl?: string;
  bio?: string;
  declaredSkills?: DeclaredSkill[];
  experience?: ExperienceItem[];
  education?: EducationItem[];
  certifications?: CertificationItem[];
  projectHistory?: ProjectItem[];
  careerInterests?: string[];
}): Promise<{ employee: Employee }> {
  return request<{ status: 'ok'; employee: Employee }>('/employees/me', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function uploadDocumentsWithProgressApi(
  files: File[],
  onProgress: (percent: number) => void,
  employeeId?: string
): Promise<DocumentUploadResponse> {
  return new Promise((resolve, reject) => {
    const formData = new FormData();
    files.forEach((file) => formData.append('files', file));
    if (employeeId) {
      formData.append('employeeId', employeeId);
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE}/documents/upload`);
    xhr.withCredentials = true;

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as DocumentUploadResponse & { message?: string };
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(parsed);
        } else if (parsed.duplicates?.length || parsed.failed?.length) {
          resolve(parsed);
        } else {
          reject(new Error(parsed.message || `Upload failed (${xhr.status})`));
        }
      } catch {
        reject(new Error(`Upload failed (${xhr.status})`));
      }
    };

    xhr.onerror = () => reject(new Error('Network error during document upload'));
    xhr.send(formData);
  });
}

export async function fetchDocumentsApi(reviewStatus?: string): Promise<{ documents: DocumentRecord[] }> {
  const qs = reviewStatus ? `?reviewStatus=${encodeURIComponent(reviewStatus)}` : '';
  return request<{ status: 'ok'; documents: DocumentRecord[] }>(`/documents${qs}`, {
    method: 'GET',
  });
}

export async function reviewDocumentApi(
  documentId: string,
  payload: {
    action: 'confirm' | 'reject';
    fullName?: string;
    email?: string;
    department?: string;
    currentTitle?: string;
    location?: string;
    phone?: string;
    bio?: string;
  }
): Promise<{ document: DocumentRecord; employee?: Employee }> {
  return request<{ status: 'ok'; document: DocumentRecord; employee?: Employee }>(
    `/documents/${documentId}/review`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function runAiDiscoveryApi(employeeId: string): Promise<{
  discoveredCount: number;
  rejectedUnsupportedCount: number;
  skills: DiscoveredSkill[];
}> {
  return request<{
    status: 'ok';
    discoveredCount: number;
    rejectedUnsupportedCount: number;
    skills: DiscoveredSkill[];
  }>(`/ai/discover/${employeeId}`, { method: 'POST' });
}

export async function fetchDiscoveredSkillsApi(employeeId: string): Promise<{
  lastDiscoveryStatus: string;
  lastDiscoveryError: string | null;
  lastDiscoveryAt: string | null;
  skills: DiscoveredSkill[];
}> {
  return request<{
    status: 'ok';
    lastDiscoveryStatus: string;
    lastDiscoveryError: string | null;
    lastDiscoveryAt: string | null;
    skills: DiscoveredSkill[];
  }>(`/ai/skills/${employeeId}`, { method: 'GET' });
}

export async function updateDiscoveredSkillStatusApi(
  skillId: string,
  status: DiscoveredSkillStatus
): Promise<{ skill: DiscoveredSkill }> {
  return request<{ status: 'ok'; skill: DiscoveredSkill }>(`/ai/skills/${skillId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function fetchColleaguesApi(): Promise<{ colleagues: ColleagueOption[] }> {
  return request<{ status: 'ok'; colleagues: ColleagueOption[] }>('/endorsements/colleagues', {
    method: 'GET',
  });
}

export async function createEndorsementApi(payload: {
  recipientEmployeeId: string;
  skillName: string;
  context: string;
  growthSuggestion?: string;
  visibility: EndorsementVisibility;
}): Promise<{ endorsement: PeerEndorsement }> {
  return request<{ status: 'ok'; endorsement: PeerEndorsement }>('/endorsements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchReceivedFeedbackApi(): Promise<{ endorsements: PeerEndorsement[] }> {
  return request<{ status: 'ok'; endorsements: PeerEndorsement[] }>('/endorsements/received', {
    method: 'GET',
  });
}

export async function fetchGivenFeedbackApi(): Promise<{ endorsements: PeerEndorsement[] }> {
  return request<{ status: 'ok'; endorsements: PeerEndorsement[] }>('/endorsements/given', {
    method: 'GET',
  });
}

export async function summarizeMyFeedbackApi(): Promise<{
  feedbackCount: number;
  summary: FeedbackThemeSummary;
}> {
  return request<{ status: 'ok'; feedbackCount: number; summary: FeedbackThemeSummary }>(
    '/endorsements/me/summarize',
    { method: 'POST' }
  );
}

export async function fetchModerationQueueApi(
  status?: string
): Promise<{ endorsements: PeerEndorsement[] }> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return request<{ status: 'ok'; endorsements: PeerEndorsement[] }>(
    `/endorsements/moderation${qs}`,
    { method: 'GET' }
  );
}

export async function moderateEndorsementApi(
  id: string,
  action: 'approve' | 'reject',
  moderationNote?: string
): Promise<{ endorsement: PeerEndorsement }> {
  return request<{ status: 'ok'; endorsement: PeerEndorsement }>(
    `/endorsements/${id}/moderate`,
    {
      method: 'PATCH',
      body: JSON.stringify({ action, moderationNote }),
    }
  );
}

export async function fetchEndorsementAnalyticsApi(): Promise<EndorsementAnalytics> {
  return request<{ status: 'ok' } & EndorsementAnalytics>('/endorsements/analytics', {
    method: 'GET',
  });
}

export async function parseProjectBriefApi(briefText: string): Promise<{
  parsed: {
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
  };
}> {
  return request('/projects/parse-brief', {
    method: 'POST',
    body: JSON.stringify({ briefText }),
  });
}

export async function createProjectApi(payload: {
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
}): Promise<{ project: Project }> {
  return request<{ status: 'ok'; project: Project }>('/projects', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchProjectsApi(): Promise<{ projects: Project[] }> {
  return request<{ status: 'ok'; projects: Project[] }>('/projects', { method: 'GET' });
}

export async function fetchProjectMatchesApi(
  projectId: string,
  weights?: ProjectWeights
): Promise<{ project: Project; matches: CandidateMatchResult[] }> {
  const params = weights
    ? `?skill=${weights.skill}&experience=${weights.experience}&availability=${weights.availability}&roleAlignment=${weights.roleAlignment}&leadership=${weights.leadership}`
    : '';
  return request<{ status: 'ok'; project: Project; matches: CandidateMatchResult[] }>(
    `/projects/${projectId}/matches${params}`,
    { method: 'GET' }
  );
}

export async function updateProjectWeightsApi(
  projectId: string,
  weights: ProjectWeights
): Promise<{ project: Project }> {
  return request<{ status: 'ok'; project: Project }>(`/projects/${projectId}/weights`, {
    method: 'PATCH',
    body: JSON.stringify(weights),
  });
}

export async function toggleShortlistCandidateApi(
  projectId: string,
  employeeId: string,
  selected: boolean
): Promise<{ project: Project }> {
  return request<{ status: 'ok'; project: Project }>(`/projects/${projectId}/shortlist`, {
    method: 'POST',
    body: JSON.stringify({ employeeId, selected }),
  });
}

export async function explainCandidateMatchApi(
  projectId: string,
  employeeId: string
): Promise<{ explanation: string; match: CandidateMatchResult }> {
  return request<{ status: 'ok'; explanation: string; match: CandidateMatchResult }>(
    `/projects/${projectId}/explain/${employeeId}`,
    { method: 'POST' }
  );
}

export async function naturalLanguageSearchApi(query: string): Promise<{
  criteria: ValidatedSearchCriteria;
  results: Employee[];
}> {
  return request<{ status: 'ok'; criteria: ValidatedSearchCriteria; results: Employee[] }>(
    '/projects/search',
    {
      method: 'POST',
      body: JSON.stringify({ query }),
    }
  );
}

export async function fetchTeamRecommendationApi(
  projectId: string
): Promise<TeamRecommendationResponse> {
  return request<{ status: 'ok' } & TeamRecommendationResponse>(
    `/projects/${projectId}/team-recommendation`,
    { method: 'GET' }
  );
}

export async function saveProposedTeamApi(
  projectId: string,
  payload: { name: string; memberIds: string[]; notes?: string }
): Promise<{ proposedTeam: ProposedTeam }> {
  return request<{ status: 'ok'; proposedTeam: ProposedTeam }>(
    `/projects/${projectId}/proposed-teams`,
    {
      method: 'POST',
      body: JSON.stringify(payload),
    }
  );
}

export async function fetchProposedTeamsApi(
  projectId: string
): Promise<{ proposedTeams: ProposedTeam[] }> {
  return request<{ status: 'ok'; proposedTeams: ProposedTeam[] }>(
    `/projects/${projectId}/proposed-teams`,
    { method: 'GET' }
  );
}

export async function fetchWorkforceAnalyticsApi(): Promise<{ analytics: WorkforceAnalytics }> {
  return request<{ status: 'ok'; analytics: WorkforceAnalytics }>('/analytics/workforce', {
    method: 'GET',
  });
}

export async function askWorkforceCopilotApi(question: string): Promise<{
  answer: string;
}> {
  return request<{ status: 'ok'; answer: string }>('/analytics/copilot', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

export async function fetchMyCareerDashboardApi(): Promise<{ career: CareerDashboardData | null }> {
  return request<{ status: 'ok'; career: CareerDashboardData | null }>('/analytics/career-me', {
    method: 'GET',
  });
}

export async function generateCareerRecommendationsApi(): Promise<{
  recommendations: {
    careerPaths: string[];
    learningSuggestions: string[];
    nextActionableStep: string;
  };
}> {
  return request('/analytics/career-me/recommendations', { method: 'POST' });
}

export async function updateMyConsentApi(payload: {
  allowAiDiscovery?: boolean;
  allowInternalMobilityMatching?: boolean;
  allowPeerAnalytics?: boolean;
}): Promise<{ consentSettings: CareerDashboardData['consentSettings'] }> {
  return request('/privacy/consent', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function fetchAccessLogsApi(): Promise<{ logs: AuditLogEntry[] }> {
  return request<{ status: 'ok'; logs: AuditLogEntry[] }>('/privacy/access-log', {
    method: 'GET',
  });
}

export async function exportMyDataApi(): Promise<Record<string, unknown>> {
  return request<Record<string, unknown>>('/privacy/export-me', { method: 'GET' });
}

export async function deleteMyAccountApi(): Promise<void> {
  await request<{ status: 'ok' }>('/privacy/delete-account', { method: 'DELETE' });
}
