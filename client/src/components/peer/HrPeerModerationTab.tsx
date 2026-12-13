import React, { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import {
  fetchEndorsementAnalyticsApi,
  fetchModerationQueueApi,
  moderateEndorsementApi,
} from '../../services/api';
import { EndorsementAnalytics, PeerEndorsement } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export const HrPeerModerationTab: React.FC = () => {
  const [queue, setQueue] = useState<PeerEndorsement[]>([]);
  const [analytics, setAnalytics] = useState<EndorsementAnalytics | null>(null);
  const [statusFilter, setStatusFilter] = useState<'flagged' | 'approved' | 'rejected' | ''>('flagged');
  const [loading, setLoading] = useState(true);
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [qRes, aRes] = await Promise.all([
        fetchModerationQueueApi(statusFilter || undefined),
        fetchEndorsementAnalyticsApi(),
      ]);
      setQueue(qRes.endorsements);
      setAnalytics(aRes);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModerate = async (id: string, action: 'approve' | 'reject') => {
    setModeratingId(id);
    try {
      await moderateEndorsementApi(id, action);
      await loadData();
    } finally {
      setModeratingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Analytics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card tone="light" padding="md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Total Endorsements
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-slate-900">
            {analytics ? analytics.total : '—'}
          </p>
        </Card>
        <Card tone="light" padding="md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Approved</p>
          <p className="mt-2 font-display text-3xl font-bold text-emerald-600">
            {analytics ? analytics.statusCounts.approved : '—'}
          </p>
        </Card>
        <Card tone="light" padding="md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Flagged for Review
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-amber-600">
            {analytics ? analytics.statusCounts.flagged : '—'}
          </p>
        </Card>
        <Card tone="light" padding="md">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Rejected</p>
          <p className="mt-2 font-display text-3xl font-bold text-rose-600">
            {analytics ? analytics.statusCounts.rejected : '—'}
          </p>
        </Card>
      </div>

      {/* Flag Pattern Breakdown */}
      {analytics && analytics.flagBreakdown.length > 0 && (
        <Card tone="light" padding="md">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Detected Integrity Flags
          </p>
          <div className="flex flex-wrap gap-2">
            {analytics.flagBreakdown.map((item) => (
              <Badge key={item.flag} tone="amber">
                {item.flag}: {item.count}
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {/* Moderation Queue */}
      <Card tone="light" padding="lg">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-600" aria-hidden="true" />
            <h3 className="font-display text-lg font-bold text-slate-900">
              Endorsement Moderation Queue
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'flagged' | 'approved' | 'rejected' | '')
              }
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="flagged">Flagged Only</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="">All Submissions</option>
            </select>
            <Button
              size="sm"
              variant="outline"
              onClick={loadData}
              leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>
        </div>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-500">Loading moderation queue...</p>
        ) : queue.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            No endorsements matching this filter.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {queue.map((item) => (
              <div key={item._id} className="py-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">
                    {item.giverName} &rarr; {item.recipientName} ·{' '}
                    <span className="text-electric-600">{item.skillName}</span>
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.fraudFlags.map((flag) => (
                      <Badge key={flag} tone="amber">
                        {flag}
                      </Badge>
                    ))}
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
                </div>
                <p className="text-xs text-slate-700">{item.context}</p>
                {item.moderationStatus === 'flagged' && (
                  <div className="flex gap-2 pt-1">
                    <Button
                      size="sm"
                      disabled={moderatingId === item._id}
                      onClick={() => handleModerate(item._id, 'approve')}
                      leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={moderatingId === item._id}
                      onClick={() => handleModerate(item._id, 'reject')}
                      leftIcon={<XCircle className="h-3.5 w-3.5 text-rose-600" />}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
