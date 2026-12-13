import React from 'react';
import { CheckCircle2, EyeOff, Quote, ShieldCheck, XCircle } from 'lucide-react';
import { DiscoveredSkill, DiscoveredSkillStatus } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

interface DiscoveredSkillCardProps {
  skill: DiscoveredSkill;
  mode: 'employee' | 'hr';
  updating?: boolean;
  onUpdateStatus: (skillId: string, status: DiscoveredSkillStatus) => void;
}

const STATUS_TONE: Record<DiscoveredSkillStatus, 'blue' | 'amber' | 'emerald' | 'violet' | 'slate' | 'rose'> = {
  ai_discovered: 'blue',
  needs_validation: 'amber',
  employee_approved: 'emerald',
  hr_verified: 'violet',
  hidden: 'slate',
  rejected: 'rose',
};

export const DiscoveredSkillCard: React.FC<DiscoveredSkillCardProps> = ({
  skill,
  mode,
  updating = false,
  onUpdateStatus,
}) => {
  const confidencePct = Math.round(skill.confidence * 100);

  return (
    <Card tone="light" padding="md" className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="font-display text-base font-bold text-slate-900">{skill.skillName}</h4>
            {skill.canonicalSkill && skill.canonicalSkill.toLowerCase() !== skill.skillName.toLowerCase() && (
              <Badge tone="blue">Normalized: {skill.canonicalSkill}</Badge>
            )}
            {skill.isHiddenFromTitle && <Badge tone="violet">Beyond Title</Badge>}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 capitalize">
            Category: <span className="font-medium text-slate-700">{skill.category}</span>
            {skill.lastUsedDate ? ` · Last used: ${skill.lastUsedDate}` : ''}
          </p>
        </div>

        <Badge tone={STATUS_TONE[skill.status]}>
          {skill.status.replace('_', ' ')}
        </Badge>
      </div>

      {/* Confidence Indicator */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-500">
            AI Extraction Confidence ({confidencePct}%) —{' '}
            <span className="italic">not proof of proficiency</span>
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-electric-500 to-violet-500"
            style={{ width: `${confidencePct}%` }}
          />
        </div>
      </div>

      {/* Verbatim Evidence Quotation */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
        <div className="flex items-start gap-2">
          <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-electric-600" aria-hidden="true" />
          <p className="italic">&ldquo;{skill.evidenceQuotation}&rdquo;</p>
        </div>
        <p className="mt-1.5 text-[11px] font-medium text-slate-500">
          Verified Source: {skill.sourceDocument}
        </p>
      </div>

      {/* Workflow Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        {mode === 'employee' ? (
          <>
            <Button
              size="sm"
              variant={skill.status === 'employee_approved' ? 'primary' : 'outline'}
              disabled={updating}
              onClick={() => onUpdateStatus(skill._id, 'employee_approved')}
              leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
            >
              Approve
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={updating}
              onClick={() => onUpdateStatus(skill._id, 'hidden')}
              leftIcon={<EyeOff className="h-3.5 w-3.5" />}
            >
              Hide
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={updating}
              onClick={() => onUpdateStatus(skill._id, 'rejected')}
              leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
            >
              Reject
            </Button>
          </>
        ) : (
          <>
            <Button
              size="sm"
              variant={skill.status === 'hr_verified' ? 'primary' : 'outline'}
              disabled={updating}
              onClick={() => onUpdateStatus(skill._id, 'hr_verified')}
              leftIcon={<ShieldCheck className="h-3.5 w-3.5" />}
            >
              HR Verify
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={updating}
              onClick={() => onUpdateStatus(skill._id, 'needs_validation')}
            >
              Needs Validation
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={updating}
              onClick={() => onUpdateStatus(skill._id, 'rejected')}
              leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
            >
              Reject
            </Button>
          </>
        )}
      </div>
    </Card>
  );
};
