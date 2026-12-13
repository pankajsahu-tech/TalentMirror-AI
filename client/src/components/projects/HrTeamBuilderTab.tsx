import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Info,
  RefreshCw,
  Save,
  UsersRound,
} from 'lucide-react';
import {
  fetchProjectsApi,
  fetchProposedTeamsApi,
  fetchTeamRecommendationApi,
  saveProposedTeamApi,
} from '../../services/api';
import {
  Project,
  ProposedTeam,
  TeamMemberContribution,
  TeamRecommendationResponse,
} from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

export const HrTeamBuilderTab: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [recommendation, setRecommendation] = useState<TeamRecommendationResponse | null>(null);
  const [draftTeam, setDraftTeam] = useState<TeamMemberContribution[]>([]);
  const [alternatives, setAlternatives] = useState<TeamMemberContribution[]>([]);
  const [savedTeams, setSavedTeams] = useState<ProposedTeam[]>([]);
  const [loading, setLoading] = useState(false);

  const [proposalName, setProposalName] = useState('');
  const [proposalNotes, setProposalNotes] = useState('');
  const [savingTeam, setSavingTeam] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadProjects = useCallback(async () => {
    const res = await fetchProjectsApi();
    setProjects(res.projects);
    if (res.projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(res.projects[0]._id);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const loadRecommendation = useCallback(async (projectId: string) => {
    if (!projectId) return;
    setLoading(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const [recRes, savedRes] = await Promise.all([
        fetchTeamRecommendationApi(projectId),
        fetchProposedTeamsApi(projectId),
      ]);
      setRecommendation(recRes);
      setDraftTeam(recRes.recommendedTeam);
      setAlternatives(recRes.alternativeCandidates);
      setSavedTeams(savedRes.proposedTeams);
      setProposalName(`${recRes.project.title} — Team Proposal`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProjectId) {
      loadRecommendation(selectedProjectId);
    }
  }, [selectedProjectId, loadRecommendation]);

  const handleReplaceMember = (removeEmployeeId: string, replacementId: string) => {
    if (!replacementId) return;
    const removed = draftTeam.find((m) => m.employeeId === removeEmployeeId);
    const replacement = alternatives.find((a) => a.employeeId === replacementId);
    if (!removed || !replacement) return;

    setDraftTeam((prev) =>
      prev.map((m) => (m.employeeId === removeEmployeeId ? replacement : m))
    );
    setAlternatives((prev) => [
      ...prev.filter((a) => a.employeeId !== replacementId),
      removed,
    ]);
  };

  const handleSaveProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProjectId || draftTeam.length === 0) return;
    setSavingTeam(true);
    setSaveError(null);
    setSaveMessage(null);
    try {
      await saveProposedTeamApi(selectedProjectId, {
        name: proposalName.trim() || 'Proposed Team',
        memberIds: draftTeam.map((m) => m.employeeId),
        notes: proposalNotes.trim() || undefined,
      });
      setSaveMessage('Proposed team saved (employees are not auto-assigned).');
      const savedRes = await fetchProposedTeamsApi(selectedProjectId);
      setSavedTeams(savedRes.proposedTeams);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save proposal');
    } finally {
      setSavingTeam(false);
    }
  };

  // Recompute live coverage for current draftTeam (supports manual member replacement!)
  const requiredSkillNames = recommendation?.project.requiredSkills.map((s) => s.name) || [];
  const coveredSet = new Set<string>();
  for (const member of draftTeam) {
    for (const sk of member.allMatchedSkills) {
      coveredSet.add(sk);
    }
  }
  const liveCovered = requiredSkillNames.filter((s) => coveredSet.has(s));
  const liveMissing = requiredSkillNames.filter((s) => !coveredSet.has(s));
  const liveCoveragePct =
    requiredSkillNames.length === 0
      ? 100
      : Math.round((liveCovered.length / requiredSkillNames.length) * 100);

  return (
    <div className="space-y-6">
      {/* Project Selector */}
      <Card tone="light" padding="lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="tb-proj" className="block text-sm font-medium text-slate-700">
              Select Project for Team Composition
            </label>
            <select
              id="tb-proj"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              {projects.length === 0 ? (
                <option value="">Create a project in Projects &amp; Matching first</option>
              ) : (
                projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} (Target size: {p.teamSize})
                  </option>
                ))
              )}
            </select>
          </div>
          <Button
            size="sm"
            variant="outline"
            disabled={!selectedProjectId}
            isLoading={loading}
            onClick={() => loadRecommendation(selectedProjectId)}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Recompute Team
          </Button>
        </div>

        {recommendation && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-electric-200 bg-electric-50/40 p-3.5 text-xs text-slate-700">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-electric-600" aria-hidden="true" />
            <div>
              <p className="font-bold text-slate-900">
                Algorithm: {recommendation.algorithmMetadata.name}
              </p>
              <p className="mt-0.5">{recommendation.algorithmMetadata.limitations}</p>
            </div>
          </div>
        )}
      </Card>

      {recommendation && (
        <>
          {/* Coverage & Conflicts Summary */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card tone="light" padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase text-slate-500">
                  Team Skill Coverage
                </p>
                <span className="font-display text-lg font-extrabold text-electric-600">
                  {liveCoveragePct}%
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-electric-500 to-emerald-500 transition-all"
                  style={{ width: `${liveCoveragePct}%` }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {liveCovered.map((s) => (
                  <Badge key={s} tone="emerald">
                    {s}
                  </Badge>
                ))}
                {liveMissing.map((s) => (
                  <Badge key={s} tone="rose">
                    Missing: {s}
                  </Badge>
                ))}
              </div>
            </Card>

            <Card tone="light" padding="md" className="space-y-2">
              <p className="text-xs font-bold uppercase text-slate-500">
                Availability &amp; Allocation Conflicts
              </p>
              {draftTeam.filter((m) => m.availabilityConflict).length === 0 ? (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 pt-1">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>No availability conflicts detected in proposed team.</span>
                </div>
              ) : (
                <ul className="space-y-1.5 text-xs text-amber-800">
                  {draftTeam
                    .filter((m) => m.availabilityConflict)
                    .map((m) => (
                      <li key={m.employeeId} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                        <span>
                          <strong>{m.fullName}:</strong> {m.availabilityConflict}
                        </span>
                      </li>
                    ))}
                </ul>
              )}
            </Card>
          </div>

          {/* Proposed Team Members + Manual Replacement */}
          <Card tone="light" padding="lg" className="space-y-4">
            <div className="flex items-center gap-2">
              <UsersRound className="h-5 w-5 text-electric-600" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Proposed Team ({draftTeam.length} / {recommendation.project.teamSize})
              </h3>
            </div>

            {draftTeam.length === 0 ? (
              <p className="text-sm text-slate-500">No employees available in organization.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {draftTeam.map((member) => (
                  <div
                    key={member.employeeId}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">{member.fullName}</span>
                        <Badge tone="blue">{member.individualMatchScore} / 100</Badge>
                        {member.availabilityConflict && (
                          <Badge tone="amber">Conflict</Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {member.currentTitle} · {member.department} · Allocations:{' '}
                        {member.existingAllocations}
                      </p>
                      <p className="text-xs text-slate-700">
                        <strong>Contribution:</strong>{' '}
                        {member.allMatchedSkills.length > 0
                          ? member.allMatchedSkills.join(', ')
                          : 'General capacity & domain support'}
                      </p>
                    </div>

                    {alternatives.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          aria-label={`Replace ${member.fullName}`}
                          defaultValue=""
                          onChange={(e) => {
                            if (e.target.value) {
                              handleReplaceMember(member.employeeId, e.target.value);
                              e.target.value = '';
                            }
                          }}
                          className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700"
                        >
                          <option value="" disabled>
                            Replace with alternative...
                          </option>
                          {alternatives.map((alt) => (
                            <option key={alt.employeeId} value={alt.employeeId}>
                              {alt.fullName} ({alt.individualMatchScore} pts)
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Save Proposed Team */}
            <form
              onSubmit={handleSaveProposal}
              className="border-t border-slate-100 pt-4 space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Proposal Name"
                  value={proposalName}
                  onChange={(e) => setProposalName(e.target.value)}
                />
                <Input
                  label="Notes (Optional)"
                  placeholder="Why this composition was chosen..."
                  value={proposalNotes}
                  onChange={(e) => setProposalNotes(e.target.value)}
                />
              </div>
              {saveError && <p className="text-xs font-medium text-rose-600">{saveError}</p>}
              {saveMessage && (
                <p className="text-xs font-medium text-emerald-700">{saveMessage}</p>
              )}
              <Button
                type="submit"
                size="sm"
                isLoading={savingTeam}
                disabled={draftTeam.length === 0}
                leftIcon={<Save className="h-3.5 w-3.5" />}
              >
                Save Proposed Team
              </Button>
            </form>
          </Card>

          {/* Saved Proposals */}
          {savedTeams.length > 0 && (
            <Card tone="light" padding="lg">
              <h3 className="font-display text-base font-bold text-slate-900 mb-3">
                Saved Team Proposals ({savedTeams.length})
              </h3>
              <div className="divide-y divide-slate-100">
                {savedTeams.map((team) => (
                  <div key={team._id} className="py-3 text-xs space-y-1">
                    <p className="font-semibold text-slate-900">{team.name}</p>
                    <p className="text-slate-600">
                      Members: {team.memberIds.map((m) => m.fullName).join(', ')}
                    </p>
                    {team.notes && <p className="text-slate-500">Notes: {team.notes}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Almost-Fit Recommendations */}
          <Card tone="light" padding="lg" className="space-y-4">
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Almost-Fit Recommendations &amp; Upskilling Paths
              </h3>
              <p className="text-xs text-slate-600">
                Close candidates with missing skills, curated learning resources, and evidence-gated
                development timelines.
              </p>
            </div>

            {recommendation.almostFitCandidates.length === 0 ? (
              <p className="text-sm text-slate-500">
                No almost-fit candidates with partial skill gaps found.
              </p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {recommendation.almostFitCandidates.map((cand) => (
                  <div
                    key={cand.employeeId}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{cand.fullName}</p>
                        <p className="text-slate-500">
                          {cand.currentTitle} · {cand.department}
                        </p>
                      </div>
                      <Badge tone="violet">{cand.individualMatchScore} / 100</Badge>
                    </div>

                    <p className="text-slate-700">{cand.whyAlmostSuitable}</p>

                    <div className="flex items-start gap-1.5 text-slate-700">
                      <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric-600" />
                      <span>
                        <strong>Est. Upskilling Time:</strong> {cand.developmentTimeEstimate}
                      </span>
                    </div>

                    <div className="space-y-1 pt-1">
                      <p className="font-semibold text-slate-700 flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5 text-violet-600" />
                        <span>Recommended Learning Resources:</span>
                      </p>
                      <ul className="space-y-1 pl-4 list-disc text-slate-600">
                        {cand.learningResources.map((res) => (
                          <li key={res.skill}>
                            <strong>{res.skill}:</strong>{' '}
                            <a
                              href={res.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-electric-600 hover:underline"
                            >
                              {res.resourceTitle} ({res.provider})
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
};
