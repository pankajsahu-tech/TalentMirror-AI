import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  deleteMyAccountApi,
  exportMyDataApi,
  fetchAccessLogsApi,
  fetchMyEmployeeProfileApi,
  updateMyConsentApi,
} from '../../services/api';
import { AuditLogEntry } from '../../types';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';

export const EmployeePrivacyTab: React.FC = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [allowAiDiscovery, setAllowAiDiscovery] = useState(true);
  const [allowMobility, setAllowMobility] = useState(true);
  const [allowPeerAnalytics, setAllowPeerAnalytics] = useState(true);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadPrivacyData = useCallback(async () => {
    const [profRes, logRes] = await Promise.all([
      fetchMyEmployeeProfileApi(),
      fetchAccessLogsApi(),
    ]);
    if (profRes.employee?.consentSettings) {
      setAllowAiDiscovery(profRes.employee.consentSettings.allowAiDiscovery);
      setAllowMobility(profRes.employee.consentSettings.allowInternalMobilityMatching);
      setAllowPeerAnalytics(profRes.employee.consentSettings.allowPeerAnalytics);
    }
    setLogs(logRes.logs);
  }, []);

  useEffect(() => {
    loadPrivacyData();
  }, [loadPrivacyData]);

  const handleSaveConsent = async () => {
    setSaving(true);
    setMessage(null);
    try {
      await updateMyConsentApi({
        allowAiDiscovery,
        allowInternalMobilityMatching: allowMobility,
        allowPeerAnalytics,
      });
      setMessage('Privacy & consent preferences saved.');
      await loadPrivacyData();
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    const data = await exportMyDataApi();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'talentmirror_my_data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteMyAccountApi();
      await logout();
      navigate('/home', { replace: true });
    } catch (err: unknown) {
      setDeleteError(err instanceof Error ? err.message : 'Unable to delete account');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <Card tone="light" padding="lg" className="space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-electric-600" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Privacy &amp; Consent Controls
          </h3>
        </div>

        <div className="space-y-3 text-sm">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={allowAiDiscovery}
              onChange={(e) => setAllowAiDiscovery(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span>Allow AI Talent Discovery &amp; Career Recommendations</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={allowMobility}
              onChange={(e) => setAllowMobility(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span>Allow Internal Mobility &amp; Project Matching</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={allowPeerAnalytics}
              onChange={(e) => setAllowPeerAnalytics(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <span>Allow Peer Feedback Aggregation</span>
          </label>
        </div>

        {message && <p className="text-xs font-medium text-emerald-700">{message}</p>}

        <div className="flex flex-wrap gap-3 pt-2">
          <Button size="sm" isLoading={saving} onClick={handleSaveConsent}>
            Save Consent Preferences
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={handleExport}
            leftIcon={<Download className="h-3.5 w-3.5" />}
          >
            Export My Data (JSON)
          </Button>
        </div>
      </Card>

      <Card tone="light" padding="lg" className="space-y-3">
        <h4 className="font-display text-base font-bold text-slate-900">
          HR Access &amp; Audit Transparency Log
        </h4>
        {logs.length === 0 ? (
          <p className="text-xs text-slate-500">No access events logged yet.</p>
        ) : (
          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-xs">
            {logs.map((log) => (
              <div key={log._id} className="py-2">
                <p className="font-semibold text-slate-800">
                  {log.action} · {log.actorName} ({log.actorRole})
                </p>
                {log.details && <p className="text-slate-500">{log.details}</p>}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card tone="light" padding="lg" className="border-rose-200 bg-rose-50/30 space-y-3">
        <h4 className="font-display text-base font-bold text-rose-800">
          Delete Account &amp; Personal Records
        </h4>
        <p className="text-xs text-rose-700">
          Permanently removes your user account, employee profile, uploaded documents, and
          AI-discovered skills.
        </p>
        {deleteError && <p className="text-xs font-semibold text-rose-700">{deleteError}</p>}
        {!confirmDelete ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmDelete(true)}
            leftIcon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
          >
            Request Account Deletion
          </Button>
        ) : (
          <div className="flex gap-2">
            <Button size="sm" isLoading={deleting} onClick={handleDeleteAccount}>
              Confirm Permanent Delete
            </Button>
            <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
};
