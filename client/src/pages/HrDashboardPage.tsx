import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  BarChart3,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Database,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Pencil,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UploadCloud,
  UserPlus,
  Users,
  UsersRound,
  XCircle,
} from 'lucide-react';
import { DiscoveredSkillCard } from '../components/ai/DiscoveredSkillCard';
import { HrWorkforceAnalyticsTab } from '../components/analytics/HrWorkforceAnalyticsTab';
import { HrWorkforceCopilotTab } from '../components/analytics/HrWorkforceCopilotTab';
import { DashboardNavItem, DashboardShell } from '../components/layout/DashboardShell';
import { HrPeerModerationTab } from '../components/peer/HrPeerModerationTab';
import { HrProjectMatchingTab } from '../components/projects/HrProjectMatchingTab';
import { HrTeamBuilderTab } from '../components/projects/HrTeamBuilderTab';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useSystemHealth } from '../hooks/useSystemHealth';
import {
  bulkImportEmployeesApi,
  createEmployeeDirectApi,
  fetchDiscoveredSkillsApi,
  fetchDocumentsApi,
  fetchOrganizationEmployeesApi,
  inviteEmployeeApi,
  reviewDocumentApi,
  runAiDiscoveryApi,
  updateDiscoveredSkillStatusApi,
  updateEmployeeByHrApi,
  uploadDocumentsWithProgressApi,
} from '../services/api';
import {
  BulkImportResponse,
  DiscoveredSkill,
  DiscoveredSkillStatus,
  DocumentRecord,
  Employee,
} from '../types';

const HR_NAV_ITEMS: DashboardNavItem[] = [
  { id: 'overview', label: 'Workspace Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'analytics', label: 'Workforce Analytics', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'copilot', label: 'Workforce Copilot', icon: <Bot className="h-4 w-4" /> },
  { id: 'directory', label: 'Talent Directory', icon: <Users className="h-4 w-4" /> },
  { id: 'invite', label: 'Add & Invite', icon: <UserPlus className="h-4 w-4" /> },
  { id: 'bulk', label: 'Bulk CSV / Excel', icon: <FileSpreadsheet className="h-4 w-4" /> },
  { id: 'documents', label: 'Resume Onboarding', icon: <FileText className="h-4 w-4" /> },
  { id: 'ai_insights', label: 'AI Skill Insights', icon: <Sparkles className="h-4 w-4" /> },
  { id: 'projects', label: 'Projects & Matching', icon: <FolderKanban className="h-4 w-4" /> },
  { id: 'team_builder', label: 'Team Builder', icon: <UsersRound className="h-4 w-4" /> },
  { id: 'moderation', label: 'Peer Moderation', icon: <ShieldAlert className="h-4 w-4" /> },
  { id: 'system', label: 'System Readiness', icon: <Activity className="h-4 w-4" /> },
];

export const HrDashboardPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('overview');
  const health = useSystemHealth();
  const { organization } = useAuth();

  const [employees, setEmployees] = useState<Employee[]>([]);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [dirPage, setDirPage] = useState(1);

  // Edit employee modal/inline state
  const [editingEmp, setEditingEmp] = useState<Employee | null>(null);
  const [editName, setEditName] = useState('');
  const [editDept, setEditDept] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Add / Invite state
  const [addMode, setAddMode] = useState<'invite' | 'direct'>('invite');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('');
  const [currentTitle, setCurrentTitle] = useState('');
  const [location, setLocation] = useState('');
  const [submittingMember, setSubmittingMember] = useState(false);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [memberSuccess, setMemberSuccess] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Bulk import state
  const [sheetFile, setSheetFile] = useState<File | null>(null);
  const [importingSheet, setImportingSheet] = useState(false);
  const [bulkResult, setBulkResult] = useState<BulkImportResponse | null>(null);
  const [bulkError, setBulkError] = useState<string | null>(null);

  // Resume upload & review state
  const [resumeFiles, setResumeFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadingResumes, setUploadingResumes] = useState(false);
  const [uploadFeedback, setUploadFeedback] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // Per-document review form overrides
  const [reviewingDoc, setReviewingDoc] = useState<DocumentRecord | null>(null);
  const [revName, setRevName] = useState('');
  const [revEmail, setRevEmail] = useState('');
  const [revDept, setRevDept] = useState('');
  const [revTitle, setRevTitle] = useState('');
  const [revError, setRevError] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  // HR AI Skill Insights state
  const [selectedAiEmpId, setSelectedAiEmpId] = useState<string>('');
  const [aiSkills, setAiSkills] = useState<DiscoveredSkill[]>([]);
  const [aiStatus, setAiStatus] = useState<string>('idle');
  const [aiError, setAiError] = useState<string | null>(null);
  const [runningAi, setRunningAi] = useState(false);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [updatingSkillId, setUpdatingSkillId] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    setLoadError(null);
    try {
      const [empRes, docRes] = await Promise.all([
        fetchOrganizationEmployeesApi(),
        fetchDocumentsApi(),
      ]);
      setEmployees(empRes.employees);
      setDocuments(docRes.documents);
    } catch (err: unknown) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load workspace data');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaceData();
  }, [loadWorkspaceData]);

  useEffect(() => {
    if (!selectedAiEmpId && employees.length > 0) {
      setSelectedAiEmpId(employees[0]._id);
    }
  }, [employees, selectedAiEmpId]);

  const loadAiSkillsForEmployee = useCallback(async (empId: string) => {
    if (!empId) return;
    setAiError(null);
    try {
      const res = await fetchDiscoveredSkillsApi(empId);
      setAiSkills(res.skills);
      setAiStatus(res.lastDiscoveryStatus);
      if (res.lastDiscoveryError) setAiError(res.lastDiscoveryError);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to load AI skills');
    }
  }, []);

  useEffect(() => {
    if (selectedAiEmpId) {
      loadAiSkillsForEmployee(selectedAiEmpId);
    }
  }, [selectedAiEmpId, loadAiSkillsForEmployee]);

  const handleMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMemberError(null);
    setMemberSuccess(null);
    setInviteUrl(null);
    setCopied(false);

    if (!fullName.trim() || !email.trim() || !department.trim() || !currentTitle.trim()) {
      setMemberError('Full name, email, department, and current title are required.');
      return;
    }

    setSubmittingMember(true);
    try {
      if (addMode === 'invite') {
        const res = await inviteEmployeeApi({
          fullName: fullName.trim(),
          email: email.trim(),
          department: department.trim(),
          currentTitle: currentTitle.trim(),
          location: location.trim() || undefined,
        });
        setInviteUrl(res.inviteUrl);
        setMemberSuccess('Employee invited successfully.');
      } else {
        await createEmployeeDirectApi({
          fullName: fullName.trim(),
          email: email.trim(),
          department: department.trim(),
          currentTitle: currentTitle.trim(),
          location: location.trim() || undefined,
        });
        setMemberSuccess('Employee record created in organization directory.');
      }
      setFullName('');
      setEmail('');
      setDepartment('');
      setCurrentTitle('');
      setLocation('');
      await loadWorkspaceData();
    } catch (err: unknown) {
      setMemberError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setSubmittingMember(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmp) return;
    setSavingEdit(true);
    try {
      await updateEmployeeByHrApi(editingEmp._id, {
        fullName: editName,
        department: editDept,
        currentTitle: editTitle,
        location: editLocation,
      });
      setEditingEmp(null);
      await loadWorkspaceData();
    } finally {
      setSavingEdit(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetFile) return;
    setImportingSheet(true);
    setBulkError(null);
    setBulkResult(null);
    try {
      const res = await bulkImportEmployeesApi(sheetFile);
      setBulkResult(res);
      setSheetFile(null);
      await loadWorkspaceData();
    } catch (err: unknown) {
      setBulkError(err instanceof Error ? err.message : 'Bulk import failed');
    } finally {
      setImportingSheet(false);
    }
  };

  const handleResumeUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (resumeFiles.length === 0) return;
    setUploadingResumes(true);
    setUploadProgress(0);
    setUploadError(null);
    setUploadFeedback(null);
    try {
      const res = await uploadDocumentsWithProgressApi(resumeFiles, setUploadProgress);
      const msgs: string[] = [];
      if (res.uploaded.length) msgs.push(`${res.uploaded.length} resume(s) parsed and queued for review.`);
      if (res.duplicates.length) msgs.push(`${res.duplicates.length} duplicate(s) skipped.`);
      if (res.failed.length) msgs.push(`${res.failed.length} failed.`);
      setUploadFeedback(msgs.join(' '));
      setResumeFiles([]);
      await loadWorkspaceData();
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingResumes(false);
    }
  };

  const openReviewModal = (doc: DocumentRecord) => {
    setReviewingDoc(doc);
    setRevName(doc.extractedProfile?.fullName || '');
    setRevEmail(doc.extractedProfile?.email || '');
    setRevDept('');
    setRevTitle('');
    setRevError(null);
  };

  const handleReviewAction = async (action: 'confirm' | 'reject') => {
    if (!reviewingDoc) return;
    setRevError(null);
    setSubmittingReview(true);
    try {
      await reviewDocumentApi(reviewingDoc._id, {
        action,
        ...(action === 'confirm'
          ? {
              fullName: revName,
              email: revEmail,
              department: revDept,
              currentTitle: revTitle,
            }
          : {}),
      });
      setReviewingDoc(null);
      await loadWorkspaceData();
    } catch (err: unknown) {
      setRevError(err instanceof Error ? err.message : 'Review failed');
    } finally {
      setSubmittingReview(false);
    }
  };

  const pendingReviewsCount = documents.filter((d) => d.reviewStatus === 'pending_review').length;
  const departmentsList = Array.from(new Set(employees.map((e) => e.department))).sort();
  const filteredEmployees = employees.filter((e) => {
    if (deptFilter && e.department !== deptFilter) return false;
    const q = searchQuery.toLowerCase();
    return (
      e.fullName.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q) ||
      e.currentTitle.toLowerCase().includes(q)
    );
  });
  const PAGE_SIZE = 15;
  const totalDirPages = Math.max(1, Math.ceil(filteredEmployees.length / PAGE_SIZE));
  const safeDirPage = Math.min(dirPage, totalDirPages);
  const pagedEmployees = filteredEmployees.slice(
    (safeDirPage - 1) * PAGE_SIZE,
    safeDirPage * PAGE_SIZE
  );

  return (
    <DashboardShell
      roleLabel="HR / Admin Workspace"
      roleBadgeTone="blue"
      navItems={HR_NAV_ITEMS}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      health={health}
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <Card tone="dark" padding="lg" className="bg-gradient-to-r from-navy-900 to-navy-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Badge tone="blue" className="mb-2">
                {organization?.name || 'Organization'} · HR / Admin
              </Badge>
              <h2 className="font-display text-2xl font-bold text-white">
                Employee Management &amp; Document Onboarding
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                Manage your directory, import CSV/Excel rosters, upload PDF/DOCX/TXT resumes, and
                review extracted profiles.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={loadWorkspaceData}
              leftIcon={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
              }
            >
              Refresh
            </Button>
          </div>
        </Card>

        {loadError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
            {loadError}
          </div>
        )}

        {activeTab === 'analytics' && <HrWorkforceAnalyticsTab />}

        {activeTab === 'copilot' && <HrWorkforceCopilotTab />}

        {activeTab === 'overview' && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Total Employees
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-slate-900">
                {loadingData ? '—' : employees.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">Organization isolated</p>
            </Card>
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Uploaded Documents
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-electric-600">
                {loadingData ? '—' : documents.length}
              </p>
              <p className="mt-1 text-xs text-slate-500">PDF, DOCX &amp; TXT</p>
            </Card>
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Pending Reviews
              </p>
              <p className="mt-2 font-display text-3xl font-bold text-amber-600">
                {loadingData ? '—' : pendingReviewsCount}
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('documents')}
                className="mt-1 text-xs font-semibold text-electric-600 hover:underline"
              >
                Open review queue &rarr;
              </button>
            </Card>
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                API &amp; Database
              </p>
              <p className="mt-2 font-display text-xl font-bold text-slate-900">
                {health.loading
                  ? 'Checking...'
                  : health.error
                  ? 'Offline'
                  : `DB ${health.data?.database.state ?? 'unknown'}`}
              </p>
              <p className="mt-1 text-xs text-slate-500">Phase {health.data?.phase ?? 3}</p>
            </Card>
          </div>
        )}

        {activeTab === 'directory' && (
          <Card tone="light" padding="lg">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Authorized Employee Directory ({filteredEmployees.length})
              </h3>
              <div className="flex flex-wrap gap-2">
                <select
                  value={deptFilter}
                  onChange={(e) => {
                    setDeptFilter(e.target.value);
                    setDirPage(1);
                  }}
                  aria-label="Filter by department"
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                >
                  <option value="">All Departments</option>
                  {departmentsList.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="search"
                  placeholder="Search name, email, title..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setDirPage(1);
                  }}
                  className="w-full sm:w-64 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            {editingEmp && (
              <form
                onSubmit={handleSaveEdit}
                className="my-4 rounded-xl border border-electric-200 bg-electric-50/40 p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-slate-900">
                    Editing: {editingEmp.email}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditingEmp(null)}
                    className="text-xs text-slate-500 hover:text-slate-800"
                  >
                    Cancel
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Full Name" value={editName} onChange={(e) => setEditName(e.target.value)} />
                  <Input label="Department" value={editDept} onChange={(e) => setEditDept(e.target.value)} />
                  <Input label="Title" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                  <Input label="Location" value={editLocation} onChange={(e) => setEditLocation(e.target.value)} />
                </div>
                <Button type="submit" size="sm" isLoading={savingEdit}>
                  Save Employee Changes
                </Button>
              </form>
            )}

            {filteredEmployees.length === 0 ? (
              <p className="py-10 text-center text-sm text-slate-500">
                No matching employees found in your organization.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Email</th>
                      <th className="py-3 pr-4">Title</th>
                      <th className="py-3 pr-4">Department</th>
                      <th className="py-3 pr-4">Source</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3">Edit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pagedEmployees.map((emp) => (
                      <tr key={emp._id}>
                        <td className="py-3 pr-4 font-medium text-slate-900">{emp.fullName}</td>
                        <td className="py-3 pr-4 text-slate-600">{emp.email}</td>
                        <td className="py-3 pr-4 text-slate-600">{emp.currentTitle}</td>
                        <td className="py-3 pr-4 text-slate-600">{emp.department}</td>
                        <td className="py-3 pr-4 text-xs text-slate-500">{emp.source}</td>
                        <td className="py-3 pr-4">
                          <Badge tone={emp.onboardingStatus === 'active' ? 'emerald' : 'amber'}>
                            {emp.onboardingStatus}
                          </Badge>
                        </td>
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingEmp(emp);
                              setEditName(emp.fullName);
                              setEditDept(emp.department);
                              setEditTitle(emp.currentTitle);
                              setEditLocation(emp.location || '');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-electric-600 hover:underline"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span>Edit</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {totalDirPages > 1 && (
                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
                    <span>
                      Page {safeDirPage} of {totalDirPages} ({filteredEmployees.length} total)
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={safeDirPage <= 1}
                        onClick={() => setDirPage((p) => Math.max(1, p - 1))}
                      >
                        Previous
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={safeDirPage >= totalDirPages}
                        onClick={() => setDirPage((p) => Math.min(totalDirPages, p + 1))}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </Card>
        )}

        {activeTab === 'invite' && (
          <Card tone="light" padding="lg" className="max-w-2xl">
            <div className="mb-5 flex gap-2">
              <Button
                size="sm"
                variant={addMode === 'invite' ? 'primary' : 'outline'}
                onClick={() => setAddMode('invite')}
              >
                Invite Employee (Login Link)
              </Button>
              <Button
                size="sm"
                variant={addMode === 'direct' ? 'primary' : 'outline'}
                onClick={() => setAddMode('direct')}
              >
                Add Employee Directly
              </Button>
            </div>

            <form onSubmit={handleMemberSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
                <Input label="Work Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                <Input label="Department" value={department} onChange={(e) => setDepartment(e.target.value)} />
                <Input label="Current Title" value={currentTitle} onChange={(e) => setCurrentTitle(e.target.value)} />
              </div>
              <Input label="Location (Optional)" value={location} onChange={(e) => setLocation(e.target.value)} />

              {memberError && <p className="text-xs font-medium text-rose-600">{memberError}</p>}
              {memberSuccess && (
                <p className="text-xs font-medium text-emerald-700">{memberSuccess}</p>
              )}

              {inviteUrl && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs space-y-2">
                  <p className="font-semibold text-emerald-900">Activation link:</p>
                  <div className="flex items-center gap-2">
                    <code className="flex-1 overflow-x-auto rounded bg-white px-2.5 py-1.5 border border-emerald-200">
                      {inviteUrl}
                    </code>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await navigator.clipboard.writeText(inviteUrl);
                        setCopied(true);
                      }}
                      leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </Button>
                  </div>
                </div>
              )}

              <Button type="submit" isLoading={submittingMember}>
                {addMode === 'invite' ? 'Send Invitation' : 'Add Employee Record'}
              </Button>
            </form>
          </Card>
        )}

        {activeTab === 'bulk' && (
          <Card tone="light" padding="lg" className="max-w-2xl space-y-4">
            <h3 className="font-display text-lg font-bold text-slate-900">
              Bulk Import Employees (CSV / Excel)
            </h3>
            <p className="text-xs text-slate-600">
              Required columns: <code>fullName</code>, <code>email</code>, <code>department</code>,{' '}
              <code>currentTitle</code>. Optional: <code>location</code>. Duplicate emails are
              automatically skipped.
            </p>
            <form onSubmit={handleBulkImport} className="space-y-4">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={(e) => setSheetFile(e.target.files?.[0] || null)}
                className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-electric-500/10 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-electric-700"
              />
              {bulkError && <p className="text-xs font-medium text-rose-600">{bulkError}</p>}
              {bulkResult && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs space-y-1">
                  <p className="font-semibold text-slate-900">
                    Imported {bulkResult.createdCount} of {bulkResult.totalRows} rows.
                  </p>
                  <p className="text-amber-700">
                    Skipped duplicates: {bulkResult.skippedDuplicates.length}
                  </p>
                  <p className="text-rose-700">Row errors: {bulkResult.rowErrors.length}</p>
                </div>
              )}
              <Button type="submit" isLoading={importingSheet} disabled={!sheetFile}>
                Import Spreadsheet
              </Button>
            </form>
          </Card>
        )}

        {activeTab === 'documents' && (
          <div className="space-y-6">
            <Card tone="light" padding="lg">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Upload Multiple Resumes (PDF, DOCX, TXT)
              </h3>
              <p className="mt-1 text-xs text-slate-500">
                Max 10 files per batch, 5 MB each. Files are parsed deterministically and queued for
                HR review.
              </p>
              <form onSubmit={handleResumeUpload} className="mt-4 space-y-4">
                <input
                  type="file"
                  multiple
                  accept=".pdf,.docx,.txt"
                  onChange={(e) => setResumeFiles(Array.from(e.target.files || []))}
                  className="block w-full text-sm text-slate-600 file:mr-4 file:rounded-xl file:border-0 file:bg-electric-500/10 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-electric-700"
                />
                {uploadingResumes && (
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
                {uploadError && <p className="text-xs font-medium text-rose-600">{uploadError}</p>}
                {uploadFeedback && (
                  <p className="text-xs font-medium text-emerald-700">{uploadFeedback}</p>
                )}
                <Button
                  type="submit"
                  isLoading={uploadingResumes}
                  disabled={resumeFiles.length === 0}
                  leftIcon={<UploadCloud className="h-4 w-4" />}
                >
                  Upload &amp; Parse ({resumeFiles.length})
                </Button>
              </form>
            </Card>

            {reviewingDoc && (
              <Card tone="light" padding="lg" className="border-electric-300 bg-electric-50/30">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-display text-base font-bold text-slate-900">
                    Review Extracted Profile: {reviewingDoc.originalName}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setReviewingDoc(null)}
                    className="text-xs text-slate-500 hover:text-slate-900"
                  >
                    Close
                  </button>
                </div>
                {reviewingDoc.extractedProfile?.detectedKeywords?.length ? (
                  <p className="mb-3 text-xs text-slate-600">
                    Detected keywords:{' '}
                    <span className="font-semibold">
                      {reviewingDoc.extractedProfile.detectedKeywords.join(', ')}
                    </span>
                  </p>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2">
                  <Input label="Full Name" value={revName} onChange={(e) => setRevName(e.target.value)} />
                  <Input label="Email" value={revEmail} onChange={(e) => setRevEmail(e.target.value)} />
                  <Input
                    label="Department"
                    placeholder="e.g. Engineering"
                    value={revDept}
                    onChange={(e) => setRevDept(e.target.value)}
                  />
                  <Input
                    label="Current Title"
                    placeholder="e.g. Senior Engineer"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                  />
                </div>
                {revError && <p className="mt-2 text-xs font-medium text-rose-600">{revError}</p>}
                <div className="mt-4 flex gap-3">
                  <Button
                    size="sm"
                    isLoading={submittingReview}
                    onClick={() => handleReviewAction('confirm')}
                    leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  >
                    Confirm &amp; Save Employee
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={submittingReview}
                    onClick={() => handleReviewAction('reject')}
                    leftIcon={<XCircle className="h-4 w-4 text-rose-600" />}
                  >
                    Reject
                  </Button>
                </div>
              </Card>
            )}

            <Card tone="light" padding="lg">
              <h3 className="font-display text-base font-bold text-slate-900 mb-4">
                Document Onboarding Queue ({documents.length})
              </h3>
              {documents.length === 0 ? (
                <p className="text-sm text-slate-500">No documents uploaded yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {documents.map((doc) => (
                    <div
                      key={doc._id}
                      className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{doc.originalName}</p>
                        <p className="text-xs text-slate-500">
                          Extracted: {doc.extractedProfile?.fullName || '—'} ·{' '}
                          {doc.extractedProfile?.email || 'No email detected'}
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
                        {doc.reviewStatus === 'pending_review' && (
                          <Button size="sm" variant="outline" onClick={() => openReviewModal(doc)}>
                            Review
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}

        {activeTab === 'ai_insights' && (
          <div className="space-y-6">
            <Card tone="light" padding="lg">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="flex-1 space-y-1.5">
                  <label htmlFor="hr-ai-emp" className="block text-sm font-medium text-slate-700">
                    Select Organization Employee
                  </label>
                  <select
                    id="hr-ai-emp"
                    value={selectedAiEmpId}
                    onChange={(e) => setSelectedAiEmpId(e.target.value)}
                    className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
                  >
                    {employees.length === 0 ? (
                      <option value="">No employees in organization</option>
                    ) : (
                      employees.map((emp) => (
                        <option key={emp._id} value={emp._id}>
                          {emp.fullName} — {emp.currentTitle} ({emp.department})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <Button
                  disabled={!selectedAiEmpId}
                  isLoading={runningAi}
                  onClick={async () => {
                    if (!selectedAiEmpId) return;
                    setRunningAi(true);
                    setAiStatus('processing');
                    setAiError(null);
                    setAiSummary(null);
                    try {
                      const res = await runAiDiscoveryApi(selectedAiEmpId);
                      setAiStatus('completed');
                      setAiSummary(
                        `Discovered ${res.discoveredCount} verified skill(s)` +
                          (res.rejectedUnsupportedCount > 0
                            ? ` (${res.rejectedUnsupportedCount} unsupported rejected).`
                            : '.')
                      );
                      await loadAiSkillsForEmployee(selectedAiEmpId);
                    } catch (err: unknown) {
                      setAiStatus('failed');
                      setAiError(err instanceof Error ? err.message : 'Discovery failed');
                    } finally {
                      setRunningAi(false);
                    }
                  }}
                  leftIcon={<Sparkles className="h-4 w-4" />}
                >
                  {aiStatus === 'failed' ? 'Retry AI Discovery' : 'Run AI Discovery'}
                </Button>
              </div>

              {aiError && (
                <div className="mt-4 flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
                  <span>{aiError}</span>
                </div>
              )}
              {aiSummary && (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
                  {aiSummary}
                </div>
              )}
            </Card>

            {aiSkills.length === 0 ? (
              <Card tone="light" padding="lg" className="text-center py-12">
                <Sparkles className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-3 text-sm text-slate-600">
                  No AI-discovered skills for this employee yet.
                </p>
              </Card>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {aiSkills.map((skill) => (
                  <DiscoveredSkillCard
                    key={skill._id}
                    skill={skill}
                    mode="hr"
                    updating={updatingSkillId === skill._id}
                    onUpdateStatus={async (skillId: string, status: DiscoveredSkillStatus) => {
                      setUpdatingSkillId(skillId);
                      try {
                        const res = await updateDiscoveredSkillStatusApi(skillId, status);
                        setAiSkills((prev) => prev.map((s) => (s._id === skillId ? res.skill : s)));
                      } finally {
                        setUpdatingSkillId(null);
                      }
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'projects' && <HrProjectMatchingTab />}

        {activeTab === 'team_builder' && <HrTeamBuilderTab />}

        {activeTab === 'moderation' && <HrPeerModerationTab />}

        {activeTab === 'system' && (
          <Card tone="light" padding="lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <Database className="h-5 w-5 text-electric-600" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Live Backend &amp; MongoDB Telemetry
                </h3>
              </div>
              <Button variant="outline" size="sm" onClick={health.refresh}>
                Refresh
              </Button>
            </div>
            <p className="mt-4 text-sm text-slate-600">
              {health.loading
                ? 'Checking...'
                : health.error
                ? health.error
                : `${health.data?.service} · Phase ${health.data?.phase} · MongoDB ${health.data?.database.state}`}
            </p>
          </Card>
        )}
      </div>
    </DashboardShell>
  );
};
