import React, { useCallback, useEffect, useState } from 'react';
import { Award, CheckCircle2, HeartHandshake, Lock, Sparkles } from 'lucide-react';
import {
  createEndorsementApi,
  fetchColleaguesApi,
  fetchGivenFeedbackApi,
  fetchReceivedFeedbackApi,
  summarizeMyFeedbackApi,
} from '../../services/api';
import {
  ColleagueOption,
  EndorsementVisibility,
  FeedbackThemeSummary,
  PeerEndorsement,
} from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

export const EmployeePeerGrowthTab: React.FC = () => {
  const [colleagues, setColleagues] = useState<ColleagueOption[]>([]);
  const [received, setReceived] = useState<PeerEndorsement[]>([]);
  const [given, setGiven] = useState<PeerEndorsement[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [recipientId, setRecipientId] = useState('');
  const [skillName, setSkillName] = useState('');
  const [context, setContext] = useState('');
  const [growthSuggestion, setGrowthSuggestion] = useState('');
  const [visibility, setVisibility] = useState<EndorsementVisibility>('recipient_and_hr');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Gemini summary state
  const [summarizing, setSummarizing] = useState(false);
  const [summaryError, setSummaryError] = useState<string | null>(null);
  const [summary, setSummary] = useState<FeedbackThemeSummary | null>(null);

  const loadPeerData = useCallback(async () => {
    setLoading(true);
    try {
      const [colRes, recRes, givRes] = await Promise.all([
        fetchColleaguesApi(),
        fetchReceivedFeedbackApi(),
        fetchGivenFeedbackApi(),
      ]);
      setColleagues(colRes.colleagues);
      setReceived(recRes.endorsements);
      setGiven(givRes.endorsements);
      if (colRes.colleagues.length > 0 && !recipientId) {
        setRecipientId(colRes.colleagues[0]._id);
      }
    } finally {
      setLoading(false);
    }
  }, [recipientId]);

  useEffect(() => {
    loadPeerData();
  }, [loadPeerData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!recipientId || !skillName.trim() || context.trim().length < 10) {
      setFormError('Select a colleague, skill, and provide at least 10 characters of context.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createEndorsementApi({
        recipientEmployeeId: recipientId,
        skillName: skillName.trim(),
        context: context.trim(),
        growthSuggestion: growthSuggestion.trim() || undefined,
        visibility,
      });
      setFormSuccess(
        res.endorsement.moderationStatus === 'flagged'
          ? 'Endorsement submitted and queued for HR integrity review.'
          : 'Peer recognition published!'
      );
      setSkillName('');
      setContext('');
      setGrowthSuggestion('');
      await loadPeerData();
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit endorsement');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSummarize = async () => {
    setSummarizing(true);
    setSummaryError(null);
    try {
      const res = await summarizeMyFeedbackApi();
      setSummary(res.summary);
    } catch (err: unknown) {
      setSummaryError(err instanceof Error ? err.message : 'Summarization failed');
    } finally {
      setSummarizing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recognize a Colleague */}
        <Card tone="light" padding="lg">
          <div className="flex items-center gap-2 mb-4">
            <HeartHandshake className="h-5 w-5 text-electric-600" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              Recognize a Colleague
            </h3>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="peer-colleague" className="block text-sm font-medium text-slate-700">
                Colleague
              </label>
              <select
                id="peer-colleague"
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                {colleagues.length === 0 ? (
                  <option value="">No colleagues found in organization</option>
                ) : (
                  colleagues.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.fullName} — {c.currentTitle} ({c.department})
                    </option>
                  ))
                )}
              </select>
            </div>

            <Input
              label="Professional Skill"
              placeholder="e.g. Cross-Functional Leadership, SQL Tuning"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
            />

            <div className="space-y-1.5">
              <label htmlFor="peer-context" className="block text-sm font-medium text-slate-700">
                Supporting Context
              </label>
              <textarea
                id="peer-context"
                rows={3}
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Describe a real collaboration or outcome..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="peer-growth" className="block text-sm font-medium text-slate-700">
                Constructive Growth Suggestion (Optional)
              </label>
              <textarea
                id="peer-growth"
                rows={2}
                value={growthSuggestion}
                onChange={(e) => setGrowthSuggestion(e.target.value)}
                placeholder="Actionable next-step suggestion..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="peer-visibility" className="block text-sm font-medium text-slate-700">
                Privacy Permission
              </label>
              <select
                id="peer-visibility"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as EndorsementVisibility)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900"
              >
                <option value="recipient_and_hr">Visible to Colleague &amp; HR</option>
                <option value="hr_only">Private to HR Only</option>
              </select>
            </div>

            {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}
            {formSuccess && (
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{formSuccess}</span>
              </div>
            )}

            <Button type="submit" isLoading={submitting} disabled={colleagues.length === 0}>
              Submit Peer Recognition
            </Button>
          </form>
        </Card>

        {/* Received Feedback + Gemini Theme Summarizer */}
        <div className="space-y-6">
          <Card tone="light" padding="lg">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-violet-600" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Received Growth Feedback ({received.length})
                </h3>
              </div>
              <Button
                size="sm"
                variant="outline"
                isLoading={summarizing}
                disabled={received.length === 0}
                onClick={handleSummarize}
                leftIcon={<Sparkles className="h-3.5 w-3.5 text-electric-600" />}
              >
                Summarize Themes
              </Button>
            </div>

            {summaryError && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {summaryError}
              </div>
            )}

            {summary && (
              <div className="mb-4 rounded-xl border border-electric-200 bg-electric-50/40 p-4 text-xs space-y-2">
                <p className="font-bold text-slate-900">AI-Summarized Recurring Themes</p>
                <p className="text-slate-700">{summary.overallSummary}</p>
                {summary.recurringStrengthThemes.length > 0 && (
                  <p className="text-emerald-800">
                    <strong>Strengths:</strong> {summary.recurringStrengthThemes.join(' · ')}
                  </p>
                )}
                {summary.constructiveGrowthThemes.length > 0 && (
                  <p className="text-violet-800">
                    <strong>Growth Areas:</strong> {summary.constructiveGrowthThemes.join(' · ')}
                  </p>
                )}
              </div>
            )}

            {loading ? (
              <p className="text-sm text-slate-500">Loading feedback...</p>
            ) : received.length === 0 ? (
              <p className="text-sm text-slate-500">
                No approved colleague feedback visible to you yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {received.map((item) => (
                  <div key={item._id} className="py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-900">{item.skillName}</span>
                      <span className="text-xs text-slate-500">From {item.giverName}</span>
                    </div>
                    <p className="text-xs text-slate-700">{item.context}</p>
                    {item.growthSuggestion && (
                      <p className="text-xs text-violet-700">
                        <strong>Growth suggestion:</strong> {item.growthSuggestion}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card tone="light" padding="lg">
            <h3 className="font-display text-base font-bold text-slate-900 mb-3">
              Endorsements You Submitted ({given.length})
            </h3>
            {given.length === 0 ? (
              <p className="text-xs text-slate-500">You have not submitted any endorsements yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {given.map((item) => (
                  <div key={item._id} className="flex items-center justify-between py-2.5 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900">
                        {item.recipientName} · {item.skillName}
                      </p>
                      {item.visibility === 'hr_only' && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Lock className="h-3 w-3" /> Private to HR
                        </span>
                      )}
                    </div>
                    <Badge
                      tone={
                        item.moderationStatus === 'approved'
                          ? 'emerald'
                          : item.moderationStatus === 'flagged'
                          ? 'amber'
                          : 'rose'
                      }
                    >
                      {item.moderationStatus}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
