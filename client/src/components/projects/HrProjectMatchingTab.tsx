import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  FolderKanban,
  Search,
  Sliders,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  createProjectApi,
  explainCandidateMatchApi,
  fetchProjectMatchesApi,
  fetchProjectsApi,
  naturalLanguageSearchApi,
  parseProjectBriefApi,
  toggleShortlistCandidateApi,
  updateProjectWeightsApi,
} from '../../services/api';
import {
  CandidateMatchResult,
  Employee,
  Project,
  ProjectRequiredSkill,
  ProjectWeights,
  ValidatedSearchCriteria,
} from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

export const HrProjectMatchingTab: React.FC = () => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [matches, setMatches] = useState<CandidateMatchResult[]>([]);
  const [weights, setWeights] = useState<ProjectWeights>({
    skill: 40,
    experience: 20,
    availability: 15,
    roleAlignment: 15,
    leadership: 10,
  });
  const [loadingMatches, setLoadingMatches] = useState(false);

  // Natural Language Search state
  const [nlQuery, setNlQuery] = useState('');
  const [searchingNl, setSearchingNl] = useState(false);
  const [nlCriteria, setNlCriteria] = useState<ValidatedSearchCriteria | null>(null);
  const [nlResults, setNlResults] = useState<Employee[] | null>(null);
  const [nlError, setNlError] = useState<string | null>(null);

  // Project Creation + AI Brief Parser state
  const [briefText, setBriefText] = useState('');
  const [parsingBrief, setParsingBrief] = useState(false);
  const [briefError, setBriefError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetDepartment, setTargetDepartment] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [minExp, setMinExp] = useState('2');
  const [duration, setDuration] = useState('6 months');
  const [teamSize, setTeamSize] = useState('3');
  const [availabilityExp, setAvailabilityExp] = useState<'full_time' | 'part_time' | 'flexible'>('full_time');
  const [leadershipReq, setLeadershipReq] = useState(false);
  const [creatingProject, setCreatingProject] = useState(false);
  const [projectMessage, setProjectMessage] = useState<string | null>(null);

  // AI Explanation per candidate
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [explainingId, setExplainingId] = useState<string | null>(null);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [showAllMatches, setShowAllMatches] = useState(false);

  const loadProjects = useCallback(async () => {
    const res = await fetchProjectsApi();
    setProjects(res.projects);
    if (res.projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(res.projects[0]._id);
      setWeights(res.projects[0].weights);
    }
  }, [selectedProjectId]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const loadMatches = useCallback(
    async (projId: string, customWeights?: ProjectWeights) => {
      if (!projId) return;
      setLoadingMatches(true);
      try {
        const res = await fetchProjectMatchesApi(projId, customWeights);
        setMatches(res.matches);
      } finally {
        setLoadingMatches(false);
      }
    },
    []
  );

  useEffect(() => {
    if (selectedProjectId) {
      loadMatches(selectedProjectId, weights);
    }
  }, [selectedProjectId, weights, loadMatches]);

  const handleParseBrief = async () => {
    setBriefError(null);
    if (briefText.trim().length < 20) {
      setBriefError('Paste at least 20 characters of a project brief.');
      return;
    }
    setParsingBrief(true);
    try {
      const res = await parseProjectBriefApi(briefText);
      const p = res.parsed;
      setTitle(p.title);
      setDescription(p.description);
      setTargetDepartment(p.targetDepartment || '');
      setSkillsText(p.requiredSkills.map((s) => s.name).join(', '));
      setMinExp(String(p.minExperienceYears));
      setDuration(p.duration);
      setTeamSize(String(p.teamSize));
      setAvailabilityExp(p.availabilityExpectation);
      setLeadershipReq(p.leadershipRequired);
      setProjectMessage('Brief parsed! Review and confirm fields below before creating.');
    } catch (err: unknown) {
      setBriefError(err instanceof Error ? err.message : 'Brief parsing failed');
    } finally {
      setParsingBrief(false);
    }
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setBriefError(null);
    setProjectMessage(null);

    if (!title.trim() || !description.trim()) {
      setBriefError('Project title and description are required.');
      return;
    }

    const requiredSkills: ProjectRequiredSkill[] = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ name, priority: 'must_have' }));

    setCreatingProject(true);
    try {
      const res = await createProjectApi({
        title: title.trim(),
        description: description.trim(),
        targetDepartment: targetDepartment.trim() || undefined,
        requiredSkills,
        minExperienceYears: Number(minExp) || 0,
        duration: duration.trim() || '3 months',
        teamSize: Math.max(1, Number(teamSize) || 1),
        availabilityExpectation: availabilityExp,
        leadershipRequired: leadershipReq,
      });
      setTitle('');
      setDescription('');
      setTargetDepartment('');
      setSkillsText('');
      setBriefText('');
      setProjectMessage(`Project "${res.project.title}" created and ready for matching.`);
      setSelectedProjectId(res.project._id);
      setWeights(res.project.weights);
      await loadProjects();
    } catch (err: unknown) {
      setBriefError(err instanceof Error ? err.message : 'Failed to create project');
    } finally {
      setCreatingProject(false);
    }
  };

  const handleNlSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nlQuery.trim()) return;
    setSearchingNl(true);
    setNlError(null);
    try {
      const res = await naturalLanguageSearchApi(nlQuery);
      setNlCriteria(res.criteria);
      setNlResults(res.results);
    } catch (err: unknown) {
      setNlError(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setSearchingNl(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Natural Language Talent Search */}
      <Card tone="light" padding="lg">
        <div className="flex items-center gap-2 mb-3">
          <Search className="h-5 w-5 text-electric-600" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Natural Language Talent Search
          </h3>
        </div>
        <form onSubmit={handleNlSearch} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={nlQuery}
            onChange={(e) => setNlQuery(e.target.value)}
            placeholder='e.g. "Find employees with TypeScript, SQL and leadership experience who are available."'
            className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm text-slate-900"
          />
          <Button type="submit" isLoading={searchingNl}>
            Search Talent
          </Button>
        </form>
        {nlError && <p className="mt-2 text-xs font-medium text-rose-600">{nlError}</p>}
        {nlCriteria && (
          <div className="mt-4 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
            <p className="font-semibold text-slate-700">
              Validated Search Criteria:{' '}
              {nlCriteria.skills.length ? nlCriteria.skills.join(', ') : 'Any skill'}
              {nlCriteria.minExperienceYears ? ` · >= ${nlCriteria.minExperienceYears} yrs` : ''}
              {nlCriteria.availability ? ` · ${nlCriteria.availability}` : ''}
              {nlCriteria.department ? ` · Dept: ${nlCriteria.department}` : ''}
            </p>
            {nlResults && (
              <p className="text-slate-600">
                Found <strong>{nlResults.length}</strong> authorized match(es):{' '}
                {nlResults.map((r) => `${r.fullName} (${r.currentTitle})`).join(', ') || 'None'}
              </p>
            )}
          </div>
        )}
      </Card>

      {/* Project Creation + AI Brief Parser */}
      <Card tone="light" padding="lg">
        <div className="flex items-center gap-2 mb-4">
          <FolderKanban className="h-5 w-5 text-violet-600" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Create Project &amp; AI Brief Parser
          </h3>
        </div>

        <div className="mb-5 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <label htmlFor="brief-input" className="block text-xs font-semibold uppercase text-slate-600">
            Optional: Paste Project Brief for AI Extraction (Review Before Confirming)
          </label>
          <textarea
            id="brief-input"
            rows={3}
            value={briefText}
            onChange={(e) => setBriefText(e.target.value)}
            placeholder="Paste project scope, required skills, team size, duration, and leadership needs..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm"
          />
          <Button
            type="button"
            size="sm"
            variant="outline"
            isLoading={parsingBrief}
            onClick={handleParseBrief}
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-electric-600" />}
          >
            Extract Requirements with Gemini
          </Button>
        </div>

        <form onSubmit={handleCreateProject} className="grid gap-4 sm:grid-cols-2">
          <Input label="Project Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input
            label="Target Department (Optional)"
            value={targetDepartment}
            onChange={(e) => setTargetDepartment(e.target.value)}
          />
          <div className="sm:col-span-2">
            <Input
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="sm:col-span-2">
            <Input
              label="Required Skills (comma-separated)"
              placeholder="React, TypeScript, SQL, System Design"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
            />
          </div>
          <Input label="Min Experience (Years)" type="number" min="0" value={minExp} onChange={(e) => setMinExp(e.target.value)} />
          <Input label="Duration" value={duration} onChange={(e) => setDuration(e.target.value)} />
          <Input label="Team Size" type="number" min="1" value={teamSize} onChange={(e) => setTeamSize(e.target.value)} />
          <div className="space-y-1.5">
            <label htmlFor="proj-avail" className="block text-sm font-medium text-slate-700">
              Availability Expectation
            </label>
            <select
              id="proj-avail"
              value={availabilityExp}
              onChange={(e) =>
                setAvailabilityExp(e.target.value as 'full_time' | 'part_time' | 'flexible')
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              <option value="full_time">Full Time</option>
              <option value="part_time">Part Time</option>
              <option value="flexible">Flexible</option>
            </select>
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <input
              id="proj-lead"
              type="checkbox"
              checked={leadershipReq}
              onChange={(e) => setLeadershipReq(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <label htmlFor="proj-lead" className="text-sm font-medium text-slate-700">
              Leadership experience required
            </label>
          </div>

          {briefError && (
            <p className="sm:col-span-2 text-xs font-medium text-rose-600">{briefError}</p>
          )}
          {projectMessage && (
            <p className="sm:col-span-2 text-xs font-medium text-emerald-700">{projectMessage}</p>
          )}

          <div className="sm:col-span-2">
            <Button type="submit" isLoading={creatingProject}>
              Confirm &amp; Create Project
            </Button>
          </div>
        </form>
      </Card>

      {/* Explainable Matching Engine + Weight Sliders */}
      <Card tone="light" padding="lg" className="space-y-6">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1 space-y-1.5">
            <label htmlFor="match-proj" className="block text-sm font-medium text-slate-700">
              Select Project for Explainable Matching
            </label>
            <select
              id="match-proj"
              value={selectedProjectId}
              onChange={(e) => {
                const id = e.target.value;
                setSelectedProjectId(id);
                const found = projects.find((p) => p._id === id);
                if (found) setWeights(found.weights);
              }}
              className="w-full max-w-md rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
            >
              {projects.length === 0 ? (
                <option value="">No projects created yet</option>
              ) : (
                projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} ({p.requiredSkills.length} skills)
                  </option>
                ))
              )}
            </select>
          </div>

          {selectedProjectId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => updateProjectWeightsApi(selectedProjectId, weights)}
            >
              Save Weight Preset
            </Button>
          )}
        </div>

        {/* Configurable Weight Sliders */}
        {selectedProjectId && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-600">
              <Sliders className="h-4 w-4 text-electric-600" />
              <span>Dynamic Scoring Weights (Updates Rankings Live)</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-5">
              {(
                [
                  ['skill', 'Skill Match'],
                  ['experience', 'Experience'],
                  ['availability', 'Availability'],
                  ['roleAlignment', 'Role Align'],
                  ['leadership', 'Leadership'],
                ] as const
              ).map(([key, label]) => (
                <div key={key} className="space-y-1">
                  <div className="flex justify-between text-xs font-medium text-slate-700">
                    <span>{label}</span>
                    <span>{weights[key]}</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={weights[key]}
                    onChange={(e) =>
                      setWeights((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                    }
                    className="w-full accent-electric-600"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {explainError && <p className="text-xs font-medium text-rose-600">{explainError}</p>}

        {loadingMatches ? (
          <p className="py-8 text-center text-sm text-slate-500">Computing deterministic scores...</p>
        ) : matches.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Create a project and add employees to view explainable rankings.
          </p>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Showing <strong>{showAllMatches ? matches.length : Math.min(10, matches.length)}</strong> of{' '}
                <strong>{matches.length}</strong> ranked candidates
              </span>
              {matches.length > 10 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setShowAllMatches((prev) => !prev)}
                >
                  {showAllMatches ? 'Show Top 10 Only' : `Show All ${matches.length}`}
                </Button>
              )}
            </div>
            {(showAllMatches ? matches : matches.slice(0, 10)).map((m, idx) => (
              <div
                key={m.employeeId}
                className={`rounded-2xl border p-5 space-y-3 transition-shadow hover:shadow-md ${
                  idx === 0
                    ? 'border-electric-300 bg-gradient-to-br from-white to-electric-50/30'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                        #{idx + 1}
                      </span>
                      <h4 className="font-display text-base font-bold text-slate-900">
                        {m.fullName}
                      </h4>
                      {m.isShortlisted && <Badge tone="emerald">HR Shortlisted</Badge>}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {m.currentTitle} · {m.department} · {m.estimatedExperienceYears} yrs exp ·{' '}
                      {m.availabilityStatus.replace('_', ' ')}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`font-display text-2xl font-extrabold ${
                        m.finalScore >= 75
                          ? 'text-emerald-600'
                          : m.finalScore >= 50
                          ? 'text-electric-600'
                          : 'text-slate-600'
                      }`}
                    >
                      {m.finalScore}
                      <span className="text-xs font-medium text-slate-400"> / 100</span>
                    </p>
                  </div>
                </div>

                {/* 5 Sub-Score Visual Pills */}
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {(
                    [
                      ['Skill', m.subScores.skillScore],
                      ['Experience', m.subScores.experienceScore],
                      ['Availability', m.subScores.availabilityScore],
                      ['Role Align', m.subScores.roleAlignmentScore],
                      ['Leadership', m.subScores.leadershipScore],
                    ] as const
                  ).map(([label, score]) => (
                    <div key={label} className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px]">
                      <div className="flex justify-between font-medium text-slate-600">
                        <span>{label}</span>
                        <span className="font-bold text-slate-900">{score}%</span>
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200">
                        <div
                          className="h-full rounded-full bg-electric-500"
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Formula Breakdown */}
                <p className="rounded-lg bg-slate-50 px-3 py-2 font-mono text-[11px] text-slate-700">
                  Formula: {m.formulaBreakdown}
                </p>

                {/* Matched Skills with Evidence */}
                <div className="text-xs space-y-1">
                  <p className="font-semibold text-slate-700">
                    Matched Skills ({m.matchedSkills.length}) &amp; Evidence:
                  </p>
                  {m.matchedSkills.length === 0 ? (
                    <p className="text-slate-500">No required skills matched yet.</p>
                  ) : (
                    <ul className="space-y-1">
                      {m.matchedSkills.map((ms) => (
                        <li key={ms.requiredSkill} className="text-slate-600">
                          <CheckCircle2 className="mr-1 inline h-3.5 w-3.5 text-emerald-600" />
                          <strong>{ms.requiredSkill}</strong> — {ms.evidenceSource}
                          {ms.evidenceQuotation ? ` ("${ms.evidenceQuotation}")` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                  {m.missingSkills.length > 0 && (
                    <p className="text-amber-700 pt-1">
                      Missing skills: {m.missingSkills.join(', ')}
                    </p>
                  )}
                </div>

                {explanations[m.employeeId] && (
                  <div className="rounded-xl border border-electric-200 bg-electric-50/40 p-3 text-xs text-slate-800">
                    <strong>AI Explanation:</strong> {explanations[m.employeeId]}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant={m.isShortlisted ? 'primary' : 'outline'}
                    onClick={async () => {
                      await toggleShortlistCandidateApi(
                        selectedProjectId,
                        m.employeeId,
                        !m.isShortlisted
                      );
                      await loadMatches(selectedProjectId, weights);
                    }}
                    leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                  >
                    {m.isShortlisted ? 'Shortlisted' : 'Shortlist Candidate'}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={explainingId === m.employeeId}
                    onClick={async () => {
                      setExplainingId(m.employeeId);
                      setExplainError(null);
                      try {
                        const res = await explainCandidateMatchApi(
                          selectedProjectId,
                          m.employeeId
                        );
                        setExplanations((prev) => ({
                          ...prev,
                          [m.employeeId]: res.explanation,
                        }));
                      } catch (err: unknown) {
                        setExplainError(err instanceof Error ? err.message : 'Explain failed');
                      } finally {
                        setExplainingId(null);
                      }
                    }}
                    leftIcon={<Sparkles className="h-3.5 w-3.5 text-electric-600" />}
                  >
                    Explain Score with AI
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
