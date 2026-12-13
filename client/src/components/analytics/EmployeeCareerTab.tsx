import React, { useCallback, useEffect, useState } from 'react';
import { Briefcase, Compass, Sparkles, TrendingUp } from 'lucide-react';
import {
  fetchMyCareerDashboardApi,
  generateCareerRecommendationsApi,
} from '../../services/api';
import { CareerDashboardData } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export const EmployeeCareerTab: React.FC = () => {
  const [career, setCareer] = useState<CareerDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiRecs, setAiRecs] = useState<{
    careerPaths: string[];
    learningSuggestions: string[];
    nextActionableStep: string;
  } | null>(null);

  const loadCareer = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchMyCareerDashboardApi();
      setCareer(res.career);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCareer();
  }, [loadCareer]);

  const handleGenerate = async () => {
    setGenerating(true);
    setAiError(null);
    try {
      const res = await generateCareerRecommendationsApi();
      setAiRecs(res.recommendations);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate recommendations');
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <Card tone="light" padding="lg">
        <p className="py-8 text-center text-sm text-slate-500">Loading career intelligence...</p>
      </Card>
    );
  }

  if (!career) {
    return (
      <Card tone="light" padding="lg">
        <p className="text-sm text-slate-600">
          Create your employee profile first to view your personalized career dashboard.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card tone="light" padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-electric-600" aria-hidden="true" />
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">
                Career Development &amp; Mobility Dashboard
              </h3>
              <p className="text-xs text-slate-500">
                Grounded in your declared skills, AI-discovered skills, peer feedback, and open
                internal projects.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            isLoading={generating}
            onClick={handleGenerate}
            leftIcon={<Sparkles className="h-4 w-4" />}
          >
            Generate AI Career Recommendations
          </Button>
        </div>

        {aiError && (
          <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {aiError}
          </p>
        )}

        {aiRecs && (
          <div className="mt-4 rounded-xl border border-electric-200 bg-electric-50/40 p-4 text-xs space-y-2">
            <p className="font-bold text-slate-900">AI Career Recommendations</p>
            <p className="text-slate-800">
              <strong>Recommended Paths:</strong> {aiRecs.careerPaths.join(' · ')}
            </p>
            <p className="text-slate-700">
              <strong>Learning Suggestions:</strong> {aiRecs.learningSuggestions.join(' · ')}
            </p>
            <p className="text-electric-700">
              <strong>Next Actionable Step:</strong> {aiRecs.nextActionableStep}
            </p>
          </div>
        )}
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card tone="light" padding="lg" className="space-y-3">
          <h4 className="font-display text-sm font-bold text-slate-900">
            Skill Overview &amp; Peer Endorsements
          </h4>
          <p className="text-xs text-slate-600">
            Declared Skills: <strong>{career.declaredSkills.length}</strong> · AI-Discovered:{' '}
            <strong>{career.aiDiscoveredSkills.length}</strong> · Approved Peer Endorsements:{' '}
            <strong>{career.peerGrowthInsights.approvedCount}</strong>
          </p>
          <div className="flex flex-wrap gap-1.5">
            {career.declaredSkills.map((s) => (
              <Badge key={s.name} tone="blue">
                {s.name}
              </Badge>
            ))}
            {career.aiDiscoveredSkills.map((s) => (
              <Badge key={s._id} tone="violet">
                {s.skillName} (AI)
              </Badge>
            ))}
          </div>
        </Card>

        <Card tone="light" padding="lg" className="space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-rose-600" />
            <h4 className="font-display text-sm font-bold text-slate-900">
              Skill Gaps Across Open Internal Projects
            </h4>
          </div>
          {career.skillGaps.length === 0 ? (
            <p className="text-xs text-emerald-700">
              No skill gaps against current open internal projects.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {career.skillGaps.map((gap) => (
                <Badge key={gap} tone="rose">
                  {gap}
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card tone="light" padding="lg" className="space-y-3">
        <div className="flex items-center gap-2">
          <Briefcase className="h-4 w-4 text-electric-600" />
          <h4 className="font-display text-sm font-bold text-slate-900">
            Internal Opportunities ({career.internalOpportunities.length})
          </h4>
        </div>
        {career.internalOpportunities.length === 0 ? (
          <p className="text-xs text-slate-500">No open internal projects in your organization yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {career.internalOpportunities.map((opp) => (
              <div key={opp.projectId} className="py-3 space-y-1">
                <p className="font-semibold text-slate-900">
                  {opp.title} ({opp.duration})
                </p>
                <p className="text-emerald-700">
                  Matched: {opp.matchedSkills.join(', ') || 'None yet'}
                </p>
                {opp.missingSkills.length > 0 && (
                  <p className="text-amber-700">To develop: {opp.missingSkills.join(', ')}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
