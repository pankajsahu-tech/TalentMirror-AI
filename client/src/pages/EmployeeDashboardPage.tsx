import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  FolderGit2,
  GraduationCap,
  HeartHandshake,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  TrendingUp,
  UploadCloud,
  UserCircle2,
} from 'lucide-react';
import { DiscoveredSkillCard } from '../components/ai/DiscoveredSkillCard';
import { EmployeeCareerTab } from '../components/analytics/EmployeeCareerTab';
import { EmployeePrivacyTab } from '../components/analytics/EmployeePrivacyTab';
import { DashboardNavItem, DashboardShell } from '../components/layout/DashboardShell';
import { EmployeePeerGrowthTab } from '../components/peer/EmployeePeerGrowthTab';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useSystemHealth } from '../hooks/useSystemHealth';
import {
  createMyEmployeeProfileApi,
  fetchDiscoveredSkillsApi,
  fetchDocumentsApi,
  fetchMyEmployeeProfileApi,
  runAiDiscoveryApi,
  updateDiscoveredSkillStatusApi,
  updateMyEmployeeProfileApi,
  uploadDocumentsWithProgressApi,
} from '../services/api';
import {
  CertificationItem,
  DeclaredSkill,
  DiscoveredSkill,
  DiscoveredSkillStatus,
  DocumentRecord,
  EducationItem,
  Employee,
  ExperienceItem,
  ProjectItem,
} from '../types';

const EMPLOYEE_NAV_ITEMS: DashboardNavItem[] = [
  { id: 'profile', label: 'My Talent Profile', icon: <UserCircle2 className="h-4 w-4" /> },
  { id: 'career', label: 'Career Dashboard', icon: <TrendingUp className="h-4 w-4" /> },
  { id: 'insights', label: 'AI Talent Insights', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'peer_growth', label: 'Peer Growth', icon: <HeartHandshake className="h-4 w-4" /> },
  { id: 'skills', label: 'Skills & Interests', icon: <Compass className="h-4 w-4" /> },
  { id: 'background', label: 'Experience & Projects', icon: <Briefcase className="h-4 w-4" /> },
  { id: 'documents', label: 'My Documents', icon: <FileText className="h-4 w-4" /> },
  { id: 'privacy', label: 'Privacy & Consent', icon: <Shield className="h-4 w-4" /> },
  { id: 'system', label: 'System Readiness', icon: <Activity className="h-4 w-4" /> },
];

export const EmployeeDashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('profile');
  const health = useSystemHealth();
  const { user, organization } = useAuth();

  const [profile, setProfile] = useState<Employee | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Basic profile fields
  const [fullName, setFullName] = useState('');
  const [department, setDepartment] = useState('');
  const [currentTitle, setCurrentTitle] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [linkedInUrl, setLinkedInUrl] = useState('');
  const [bio, setBio] = useState('');

  // Structured arrays
  const [declaredSkills, setDeclaredSkills] = useState<DeclaredSkill[]>([]);
  const [careerInterests, setCareerInterests] = useState<string[]>([]);
  const [experience, setExperience] = useState<ExperienceItem[]>([]);
  const [education, setEducation] = useState<EducationItem[]>([]);
  const [certifications, setCertifications] = useState<CertificationItem[]>([]);
  const [projectHistory, setProjectHistory] = useState<ProjectItem[]>([]);

  // Quick-add inputs
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<DeclaredSkill['level']>('intermediate');
  const [newSkillYears, setNewSkillYears] = useState('');
  const [newInterest, setNewInterest] = useState('');

  const [expCompany, setExpCompany] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [expStart, setExpStart] = useState('');
  const [expEnd, setExpEnd] = useState('');
  const [expDesc, setExpDesc] = useState('');

  const [eduInst, setEduInst] = useState('');
  const [eduDegree, setEduDegree] = useState('');
  const [eduField, setEduField] = useState('');
  const [eduYear, setEduYear] = useState('');

  const [certName, setCertName] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDate, setCertDate] = useState('');

  const [projName, setProjName] = useState('');
  const [projRole, setProjRole] = useState('');
  const [projTech, setProjTech] = useState('');
  const [projSummary, setProjSummary] = useState('');

  // Document upload state
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [docFeedback, setDocFeedback] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  // AI Talent Insights state
  const [discoveredSkills, setDiscoveredSkills] = useState<DiscoveredSkill[]>([]);
  const [discoveryStatus, setDiscoveryStatus] = useState<string>('idle');
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [runningDiscovery, setRunningDiscovery] = useState(false);
  const [discoverySummary, setDiscoverySummary] = useState<string | null>(null);
  const [updatingSkillId, setUpdatingSkillId] = useState<string | null>(null);

  const hydrateFromProfile = (emp: Employee | null) => {
    setProfile(emp);
    if (!emp) return;
    setFullName(emp.fullName || '');
    setDepartment(emp.department || '');
    setCurrentTitle(emp.currentTitle || '');
    setLocation(emp.location || '');
    setPhone(emp.phone || '');
    setLinkedInUrl(emp.linkedInUrl || '');
    setBio(emp.bio || '');
    setDeclaredSkills(emp.declaredSkills || []);
    setCareerInterests(emp.careerInterests || []);
    setExperience(emp.experience || []);
    setEducation(emp.education || []);
    setCertifications(emp.certifications || []);
    setProjectHistory(emp.projectHistory || []);
  };

  const loadData = useCallback(async () => {
    setLoadingProfile(true);
    setProfileError(null);
    try {
      const [profRes, docRes] = await Promise.all([
        fetchMyEmployeeProfileApi(),
        fetchDocumentsApi(),
      ]);
      hydrateFromProfile(profRes.employee);
      setDocuments(docRes.documents);
      if (profRes.employee?._id) {
        const aiRes = await fetchDiscoveredSkillsApi(profRes.employee._id);
        setDiscoveredSkills(aiRes.skills);
        setDiscoveryStatus(aiRes.lastDiscoveryStatus);
        setDiscoveryError(aiRes.lastDiscoveryError);
      }
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Unable to load profile');
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (!department.trim() || !currentTitle.trim()) {
      setProfileError('Department and current title are required.');
      return;
    }
    setSaving(true);
    try {
      const res = await createMyEmployeeProfileApi({
        department: department.trim(),
        currentTitle: currentTitle.trim(),
        location: location.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      hydrateFromProfile(res.employee);
      setSaveMessage('Employee profile created.');
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Failed to create profile');
    } finally {
      setSaving(false);
    }
  };

  const savePartialProfile = async (
    payload: Parameters<typeof updateMyEmployeeProfileApi>[0],
    successText: string
  ) => {
    setSaving(true);
    setSaveMessage(null);
    setProfileError(null);
    try {
      const res = await updateMyEmployeeProfileApi(payload);
      hydrateFromProfile(res.employee);
      setSaveMessage(successText);
    } catch (err: unknown) {
      setProfileError(err instanceof Error ? err.message : 'Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = async () => {
    if (!newSkillName.trim()) return;
    const updated = [
      ...declaredSkills,
      {
        name: newSkillName.trim(),
        level: newSkillLevel,
        yearsOfExperience: newSkillYears ? Number(newSkillYears) : undefined,
      },
    ];
    setNewSkillName('');
    setNewSkillYears('');
    await savePartialProfile({ declaredSkills: updated }, 'Declared skill added.');
  };

  const handleRemoveSkill = async (idx: number) => {
    const updated = declaredSkills.filter((_, i) => i !== idx);
    await savePartialProfile({ declaredSkills: updated }, 'Skill removed.');
  };

  const handleAddInterest = async () => {
    if (!newInterest.trim()) return;
    const updated = [...careerInterests, newInterest.trim()];
    setNewInterest('');
    await savePartialProfile({ careerInterests: updated }, 'Career interest added.');
  };

  const handleRemoveInterest = async (idx: number) => {
    const updated = careerInterests.filter((_, i) => i !== idx);
    await savePartialProfile({ careerInterests: updated }, 'Career interest removed.');
  };

  const handleAddExperience = async () => {
    if (!expCompany.trim() || !expTitle.trim() || !expStart.trim()) return;
    const updated: ExperienceItem[] = [
      ...experience,
      {
        company: expCompany.trim(),
        title: expTitle.trim(),
        startDate: expStart.trim(),
        endDate: expEnd.trim() || undefined,
        current: !expEnd.trim(),
        description: expDesc.trim() || undefined,
      },
    ];
    setExpCompany('');
    setExpTitle('');
    setExpStart('');
    setExpEnd('');
    setExpDesc('');
    await savePartialProfile({ experience: updated }, 'Experience added.');
  };

  const handleAddEducation = async () => {
    if (!eduInst.trim() || !eduDegree.trim()) return;
    const updated: EducationItem[] = [
      ...education,
      {
        institution: eduInst.trim(),
        degree: eduDegree.trim(),
        fieldOfStudy: eduField.trim() || undefined,
        graduationYear: eduYear.trim() || undefined,
      },
    ];
    setEduInst('');
    setEduDegree('');
    setEduField('');
    setEduYear('');
    await savePartialProfile({ education: updated }, 'Education added.');
  };

  const handleAddCertification = async () => {
    if (!certName.trim() || !certIssuer.trim()) return;
    const updated: CertificationItem[] = [
      ...certifications,
      {
        name: certName.trim(),
        issuer: certIssuer.trim(),
        issueDate: certDate.trim() || undefined,
      },
    ];
    setCertName('');
    setCertIssuer('');
    setCertDate('');
    await savePartialProfile({ certifications: updated }, 'Certification added.');
  };

  const handleAddProject = async () => {
    if (!projName.trim() || !projRole.trim() || !projSummary.trim()) return;
    const updated: ProjectItem[] = [
      ...projectHistory,
      {
        name: projName.trim(),
        role: projRole.trim(),
        summary: projSummary.trim(),
        technologies: projTech
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      },
    ];
    setProjName('');
    setProjRole('');
    setProjTech('');
    setProjSummary('');
    await savePartialProfile({ projectHistory: updated }, 'Project added.');
  };

  const handleDocumentUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedFiles.length === 0) return;
    setUploadingDocs(true);
    setUploadProgress(0);
    setDocError(null);
    setDocFeedback(null);

    try {
      const res = await uploadDocumentsWithProgressApi(selectedFiles, setUploadProgress);
      const parts: string[] = [];
      if (res.uploaded.length > 0) parts.push(`Uploaded ${res.uploaded.length} file(s).`);
      if (res.duplicates.length > 0) {
        parts.push(`Skipped ${res.duplicates.length} duplicate(s).`);
      }
      if (res.failed.length > 0) parts.push(`${res.failed.length} failed.`);
      setDocFeedback(parts.join(' '));
      setSelectedFiles([]);
      await loadData();
    } catch (err: unknown) {
      setDocError(err instanceof Error ? err.message : 'Document upload failed');
    } finally {
      setUploadingDocs(false);
    }
  };

  const handleRunDiscovery = async () => {
    if (!profile?._id) return;
    setRunningDiscovery(true);
    setDiscoveryStatus('processing');
    setDiscoveryError(null);
    setDiscoverySummary(null);
    try {
      const res = await runAiDiscoveryApi(profile._id);
      setDiscoveryStatus('completed');
      setDiscoverySummary(
        `Discovered ${res.discoveredCount} verified skill(s)` +
          (res.rejectedUnsupportedCount > 0
            ? ` (${res.rejectedUnsupportedCount} unsupported candidate(s) rejected by evidence verifier).`
            : '.')
      );
      await loadData();
    } catch (err: unknown) {
      setDiscoveryStatus('failed');
      setDiscoveryError(err instanceof Error ? err.message : 'AI discovery failed');
    } finally {
      setRunningDiscovery(false);
    }
  };

  const handleSkillStatusChange = async (skillId: string, status: DiscoveredSkillStatus) => {
    setUpdatingSkillId(skillId);
    try {
      const res = await updateDiscoveredSkillStatusApi(skillId, status);
      setDiscoveredSkills((prev) => prev.map((s) => (s._id === skillId ? res.skill : s)));
    } catch (err: unknown) {
      setDiscoveryError(err instanceof Error ? err.message : 'Failed to update skill status');
    } finally {
      setUpdatingSkillId(null);
    }
  };

  return (
    <DashboardShell
      roleLabel="Employee Intelligence Portal"
      roleBadgeTone="violet"
      navItems={EMPLOYEE_NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      health={health}
    >
      <div className="mx-auto max-w-5xl space-y-6">
        <Card tone="dark" padding="lg" className="bg-gradient-to-r from-navy-900 to-navy-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge tone="violet" className="mb-2">
                {organization?.name || 'Organization'} · Employee Portal
              </Badge>
              <h2 className="font-display text-2xl font-bold text-white">
                Welcome, {user?.fullName}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Build your verified capability profile and upload resumes (PDF, DOCX, TXT).
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadData}
              leftIcon={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingProfile ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
            >
              Refresh
            </Button>
          </div>
        </Card>

        {profileError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {profileError}
          </div>
        )}

        {saveMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{saveMessage}</span>
          </div>
        )}

        {/* Create Profile if missing */}
        {!loadingProfile && !profile && activeTab !== 'system' && (
          <Card tone="light" padding="lg">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Create Your Employee Profile
            </h3>
            <p className="mt-1 text-sm text-slate-600">
              Complete your baseline role details to unlock skills, experience, and document uploads.
            </p>
            <form onSubmit={handleCreateProfile} className="mt-4 grid gap-4 sm:grid-cols-2">
              <Input
                label="Department"
                placeholder="Engineering"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
              />
              <Input
                label="Current Title"
                placeholder="Product Engineer"
                value={currentTitle}
                onChange={(e) => setCurrentTitle(e.target.value)}
              />
              <Input
                label="Location (Optional)"
                placeholder="Remote"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
              <Input
                label="Short Bio (Optional)"
                placeholder="Focus areas..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
              <div className="sm:col-span-2">
                <Button type="submit" isLoading={saving}>
                  Create Profile
                </Button>
              </div>
            </form>
          </Card>
        )}

        {profile && activeTab === 'profile' && (
          <Card tone="light" padding="lg">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Professional Information
            </h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                savePartialProfile(
                  { fullName, department, currentTitle, location, phone, linkedInUrl, bio },
                  'Professional information saved.'
                );
              }}
              className="mt-4 grid gap-4 sm:grid-cols-2"
            >
              <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
              <Input label="Department" value={department} onChange={(e) => setDepartment(e.target.value)} />
              <Input label="Current Title" value={currentTitle} onChange={(e) => setCurrentTitle(e.target.value)} />
              <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
              <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <Input
                label="LinkedIn URL"
                placeholder="https://linkedin.com/in/..."
                value={linkedInUrl}
                onChange={(e) => setLinkedInUrl(e.target.value)}
              />
              <div className="sm:col-span-2 space-y-1.5">
                <label htmlFor="emp-bio" className="block text-sm font-medium text-slate-700">
                  Professional Summary
                </label>
                <textarea
                  id="emp-bio"
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-electric-600 focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" isLoading={saving}>
                  Save Professional Info
                </Button>
              </div>
            </form>
          </Card>
        )}

        {profile && activeTab === 'career' && <EmployeeCareerTab />}

        {profile && activeTab === 'insights' && (
          <div className="space-y-6">
            <Card tone="light" padding="lg">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-electric-600" aria-hidden="true" />
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      AI Hidden Talent Insights
                    </h3>
                    <Badge
                      tone={
                        discoveryStatus === 'completed'
                          ? 'emerald'
                          : discoveryStatus === 'failed'
                          ? 'rose'
                          : discoveryStatus === 'processing'
                          ? 'amber'
                          : 'slate'
                      }
                    >
                      {discoveryStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Gemini analyzes your profile, projects, and uploaded documents. Every skill is
                    verified against verbatim evidence quotes from your real files.
                  </p>
                </div>

                <Button
                  onClick={handleRunDiscovery}
                  isLoading={runningDiscovery}
                  leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
                >
                  {discoveryStatus === 'failed' ? 'Retry AI Discovery' : 'Run AI Discovery'}
                </Button>
              </div>

              {discoveryError && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  <span>{discoveryError}</span>
                  <Button size="sm" variant="outline" onClick={handleRunDiscovery}>
                    Retry
                  </Button>
                </div>
              )}

              {discoverySummary && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                  {discoverySummary}
                </div>
              )}
            </Card>

            {discoveredSkills.length === 0 ? (
              <Card tone="light" padding="lg" className="text-center py-12">
                <Sparkles className="mx-auto h-9 w-9 text-slate-400" aria-hidden="true" />
                <h4 className="mt-3 font-display text-base font-bold text-slate-900">
                  No AI-discovered skills yet
                </h4>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
                  Add your experience/projects or upload a resume in &ldquo;My Documents&rdquo;,
                  then click &ldquo;Run AI Discovery&rdquo;.
                </p>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {discoveredSkills.map((skill) => (
                  <DiscoveredSkillCard
                    key={skill._id}
                    skill={skill}
                    mode="employee"
                    updating={updatingSkillId === skill._id}
                    onUpdateStatus={handleSkillStatusChange}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {profile && activeTab === 'peer_growth' && <EmployeePeerGrowthTab />}

        {profile && activeTab === 'skills' && (
          <div className="grid gap-6 lg:grid-cols-2">
            <Card tone="light" padding="lg">
              <h3 className="font-display text-base font-bold text-slate-900">Declared Skills</h3>
              <div className="mt-4 space-y-3">
                <div className="grid gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Skill (e.g. React)"
                    value={newSkillName}
                    onChange={(e) => setNewSkillName(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(e.target.value as DeclaredSkill['level'])}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="beginner">Beginner</option>
                    <option value="intermediate">Intermediate</option>
                    <option value="advanced">Advanced</option>
                    <option value="expert">Expert</option>
                  </select>
                  <input
                    type="number"
                    min="0"
                    placeholder="Years"
                    value={newSkillYears}
                    onChange={(e) => setNewSkillYears(e.target.value)}
                    className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <Button size="sm" onClick={handleAddSkill} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                  Add Skill
                </Button>
              </div>

              <ul className="mt-5 divide-y divide-slate-100">
                {declaredSkills.length === 0 ? (
                  <li className="py-4 text-xs text-slate-500">No declared skills added yet.</li>
                ) : (
                  declaredSkills.map((sk, idx) => (
                    <li key={`${sk.name}-${idx}`} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <span className="font-semibold text-slate-900">{sk.name}</span>
                        <span className="ml-2 text-xs text-slate-500">
                          {sk.level}
                          {sk.yearsOfExperience !== undefined ? ` · ${sk.yearsOfExperience}y` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(idx)}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label={`Remove ${sk.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </Card>

            <Card tone="light" padding="lg">
              <h3 className="font-display text-base font-bold text-slate-900">Career Interests</h3>
              <div className="mt-4 flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. AI Engineering, People Leadership"
                  value={newInterest}
                  onChange={(e) => setNewInterest(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <Button size="sm" onClick={handleAddInterest}>
                  Add
                </Button>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {careerInterests.length === 0 ? (
                  <p className="text-xs text-slate-500">No career interests added yet.</p>
                ) : (
                  careerInterests.map((interest, idx) => (
                    <span
                      key={`${interest}-${idx}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-700"
                    >
                      {interest}
                      <button
                        type="button"
                        onClick={() => handleRemoveInterest(idx)}
                        className="hover:text-rose-600"
                        aria-label={`Remove ${interest}`}
                      >
                        &times;
                      </button>
                    </span>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}

        {profile && activeTab === 'background' && (
          <div className="space-y-6">
            {/* Experience */}
            <Card tone="light" padding="lg">
              <div className="flex items-center gap-2 mb-4">
                <Briefcase className="h-4 w-4 text-electric-600" />
                <h3 className="font-display text-base font-bold text-slate-900">Work Experience</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Company" value={expCompany} onChange={(e) => setExpCompany(e.target.value)} />
                <Input label="Title" value={expTitle} onChange={(e) => setExpTitle(e.target.value)} />
                <Input label="Start Date" placeholder="2022-01" value={expStart} onChange={(e) => setExpStart(e.target.value)} />
                <Input label="End Date (blank if current)" placeholder="2024-06" value={expEnd} onChange={(e) => setExpEnd(e.target.value)} />
                <div className="sm:col-span-2">
                  <Input label="Description (Optional)" value={expDesc} onChange={(e) => setExpDesc(e.target.value)} />
                </div>
              </div>
              <Button className="mt-3" size="sm" onClick={handleAddExperience}>
                Add Experience
              </Button>
              <div className="mt-4 divide-y divide-slate-100">
                {experience.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.title} · {item.company}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.startDate} – {item.current ? 'Present' : item.endDate}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        savePartialProfile(
                          { experience: experience.filter((_, i) => i !== idx) },
                          'Experience removed.'
                        )
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>

            {/* Education & Certifications */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card tone="light" padding="lg">
                <div className="flex items-center gap-2 mb-4">
                  <GraduationCap className="h-4 w-4 text-electric-600" />
                  <h3 className="font-display text-base font-bold text-slate-900">Education</h3>
                </div>
                <div className="space-y-3">
                  <Input label="Institution" value={eduInst} onChange={(e) => setEduInst(e.target.value)} />
                  <Input label="Degree" value={eduDegree} onChange={(e) => setEduDegree(e.target.value)} />
                  <div className="grid grid-cols-2 gap-2">
                    <Input label="Field" value={eduField} onChange={(e) => setEduField(e.target.value)} />
                    <Input label="Year" value={eduYear} onChange={(e) => setEduYear(e.target.value)} />
                  </div>
                  <Button size="sm" onClick={handleAddEducation}>
                    Add Education
                  </Button>
                </div>
                <div className="mt-4 divide-y divide-slate-100">
                  {education.map((edu, idx) => (
                    <div key={idx} className="flex justify-between py-2 text-xs">
                      <span>
                        <strong>{edu.degree}</strong> — {edu.institution}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          savePartialProfile(
                            { education: education.filter((_, i) => i !== idx) },
                            'Education removed.'
                          )
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>

              <Card tone="light" padding="lg">
                <div className="flex items-center gap-2 mb-4">
                  <Award className="h-4 w-4 text-violet-600" />
                  <h3 className="font-display text-base font-bold text-slate-900">Certifications</h3>
                </div>
                <div className="space-y-3">
                  <Input label="Certification Name" value={certName} onChange={(e) => setCertName(e.target.value)} />
                  <Input label="Issuer" value={certIssuer} onChange={(e) => setCertIssuer(e.target.value)} />
                  <Input label="Issue Date" placeholder="2025" value={certDate} onChange={(e) => setCertDate(e.target.value)} />
                  <Button size="sm" onClick={handleAddCertification}>
                    Add Certification
                  </Button>
                </div>
                <div className="mt-4 divide-y divide-slate-100">
                  {certifications.map((cert, idx) => (
                    <div key={idx} className="flex justify-between py-2 text-xs">
                      <span>
                        <strong>{cert.name}</strong> · {cert.issuer}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          savePartialProfile(
                            { certifications: certifications.filter((_, i) => i !== idx) },
                            'Certification removed.'
                          )
                        }
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Project History */}
            <Card tone="light" padding="lg">
              <div className="flex items-center gap-2 mb-4">
                <FolderGit2 className="h-4 w-4 text-electric-600" />
                <h3 className="font-display text-base font-bold text-slate-900">Project History</h3>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Project Name" value={projName} onChange={(e) => setProjName(e.target.value)} />
                <Input label="Your Role" value={projRole} onChange={(e) => setProjRole(e.target.value)} />
                <div className="sm:col-span-2">
                  <Input
                    label="Technologies (comma-separated)"
                    placeholder="React, Node.js, MongoDB"
                    value={projTech}
                    onChange={(e) => setProjTech(e.target.value)}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input label="Summary" value={projSummary} onChange={(e) => setProjSummary(e.target.value)} />
                </div>
              </div>
              <Button className="mt-3" size="sm" onClick={handleAddProject}>
                Add Project
              </Button>
              <div className="mt-4 divide-y divide-slate-100">
                {projectHistory.map((proj, idx) => (
                  <div key={idx} className="flex items-start justify-between py-2.5 text-sm">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {proj.name} ({proj.role})
                      </p>
                      <p className="text-xs text-slate-600">{proj.summary}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        savePartialProfile(
                          { projectHistory: projectHistory.filter((_, i) => i !== idx) },
                          'Project removed.'
                        )
                      }
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-6">
            <Card tone="light" padding="lg">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Upload Resume / Supporting Documents
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Supported formats: PDF, DOCX, TXT (max 5 MB per file). Duplicate files are
                automatically detected via SHA-256 checksum.
              </p>

              <form onSubmit={handleDocumentUpload} className="mt-4 space-y-4">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                  className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-electric-500/10 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-electric-700 hover:file:bg-electric-500/20"
                />

                {uploadingDocs && (
                  <div className="space-y-1">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full bg-electric-600 transition-all"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500">Uploading... {uploadProgress}%</p>
                  </div>
                )}

                {docError && <p className="text-xs font-medium text-rose-600">{docError}</p>}
                {docFeedback && <p className="text-xs font-medium text-emerald-700">{docFeedback}</p>}

                <Button
                  type="submit"
                  isLoading={uploadingDocs}
                  disabled={selectedFiles.length === 0}
                  leftIcon={<UploadCloud className="h-4 w-4" aria-hidden="true" />}
                >
                  Upload Selected ({selectedFiles.length})
                </Button>
              </form>
            </Card>

            <Card tone="light" padding="lg">
              <h3 className="font-display text-base font-bold text-slate-900 mb-4">
                My Uploaded Documents
              </h3>
              {documents.length === 0 ? (
                <p className="text-sm text-slate-500">No documents uploaded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <div key={doc._id} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">{doc.originalName}</p>
                        <p className="text-xs text-slate-500">
                          {(doc.sizeBytes / 1024).toFixed(1)} KB · {doc.fileExtension.toUpperCase()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          tone={
                            doc.processingStatus === 'processed'
                              ? 'emerald'
                              : doc.processingStatus === 'failed'
                              ? 'rose'
                              : 'amber'
                          }
                        >
                          {doc.processingStatus}
                        </Badge>
                        <Badge
                          tone={
                            doc.reviewStatus === 'confirmed'
                              ? 'blue'
                              : doc.reviewStatus === 'rejected'
                              ? 'rose'
                              : 'slate'
                          }
                        >
                          {doc.reviewStatus.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === 'privacy' && <EmployeePrivacyTab />}

        {activeTab === 'system' && (
          <Card tone="light" padding="lg">
            <h3 className="font-display text-base font-bold text-slate-900">
              Platform Connection Status
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              {health.loading
                ? 'Checking backend health...'
                : health.error
                ? `Backend unreachable: ${health.error}`
                : `Connected to ${health.data?.service} (Phase ${health.data?.phase}) · MongoDB is ${health.data?.database.state}.`}
            </p>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
};
