import React, { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Calculator, RefreshCw, ShieldCheck } from 'lucide-react';
import { fetchAccessLogsApi, fetchWorkforceAnalyticsApi } from '../../services/api';
import { AuditLogEntry, WorkforceAnalytics } from '../../types';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';

const CHART_COLORS = ['#3b82f6', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b'];

export const HrWorkforceAnalyticsTab: React.FC = () => {
  const [analytics, setAnalytics] = useState<WorkforceAnalytics | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Configurable ROI assumptions (explicitly labeled as estimates)
  const [externalHireCost, setExternalHireCost] = useState(28000);
  const [internalUpskillCost, setInternalUpskillCost] = useState(3500);
  const [externalHireWeeks, setExternalHireWeeks] = useState(12);
  const [internalTransitionWeeks, setInternalTransitionWeeks] = useState(3);
  const [rolesFilledInternally, setRolesFilledInternally] = useState(3);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, lRes] = await Promise.all([
        fetchWorkforceAnalyticsApi(),
        fetchAccessLogsApi(),
      ]);
      setAnalytics(aRes.analytics);
      setAuditLogs(lRes.logs);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const estimatedExternalTotal = externalHireCost * rolesFilledInternally;
  const estimatedInternalTotal = internalUpskillCost * rolesFilledInternally;
  const estimatedSavings = estimatedExternalTotal - estimatedInternalTotal;
  const estimatedTimeSavedWeeks = Math.max(
    0,
    (externalHireWeeks - internalTransitionWeeks) * rolesFilledInternally
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-electric-600" aria-hidden="true" />
          <h3 className="font-display text-lg font-bold text-slate-900">
            Workforce Intelligence &amp; Analytics
          </h3>
        </div>
        <Button
          size="sm"
          variant="outline"
          onClick={loadAnalytics}
          leftIcon={<RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />}
        >
          Refresh Analytics
        </Button>
      </div>

      {loading || !analytics ? (
        <Card tone="light" padding="lg">
          <p className="py-10 text-center text-sm text-slate-500">
            Aggregating organization records...
          </p>
        </Card>
      ) : (
        <>
          {/* Overview KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase text-slate-500">Employees</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900">
                {analytics.overview.totalEmployees}
              </p>
            </Card>
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase text-slate-500">Verified Skills</p>
              <p className="mt-1 font-display text-3xl font-bold text-electric-600">
                {analytics.overview.verifiedSkillsCount}
              </p>
            </Card>
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase text-slate-500">Hidden Talent</p>
              <p className="mt-1 font-display text-3xl font-bold text-violet-600">
                {analytics.overview.hiddenTalentCount}
              </p>
            </Card>
            <Card tone="light" padding="md">
              <p className="text-xs font-semibold uppercase text-slate-500">Open Projects</p>
              <p className="mt-1 font-display text-3xl font-bold text-emerald-600">
                {analytics.overview.openProjectsCount}
              </p>
            </Card>
          </div>

          {/* Recharts Row 1 */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card tone="light" padding="lg">
              <h4 className="font-display text-sm font-bold text-slate-900 mb-4">
                Verified Skill Distribution
              </h4>
              {analytics.verifiedSkillDistribution.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">No verified skills yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.verifiedSkillDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#3b82f6" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card tone="light" padding="lg">
              <h4 className="font-display text-sm font-bold text-slate-900 mb-4">
                Employee Availability Distribution
              </h4>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={analytics.availabilityDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label
                    >
                      {analytics.availabilityDistribution.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          {/* Recharts Row 2: Department Skill Map & Utilization */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card tone="light" padding="lg">
              <h4 className="font-display text-sm font-bold text-slate-900 mb-4">
                Department Headcount &amp; Declared Skills
              </h4>
              {analytics.departmentSkillMap.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">No departments yet.</p>
              ) : (
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.departmentSkillMap}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="department" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="headcount" name="Headcount" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="skillCount" name="Declared Skills" fill="#06b6d4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card>

            <Card tone="light" padding="lg">
              <h4 className="font-display text-sm font-bold text-slate-900 mb-4">
                Hidden Talent by Category &amp; Project Skill Gaps
              </h4>
              <div className="space-y-4 text-xs">
                <div>
                  <p className="font-semibold text-slate-700 mb-1.5">Hidden Talent Categories</p>
                  {analytics.hiddenTalentDistribution.length === 0 ? (
                    <p className="text-slate-500">No AI-discovered hidden skills yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {analytics.hiddenTalentDistribution.map((h) => (
                        <Badge key={h.category} tone="violet">
                          {h.category}: {h.count}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-semibold text-slate-700 mb-1.5">Project Skill Gaps</p>
                  {analytics.projectSkillGaps.length === 0 ? (
                    <p className="text-emerald-700">No unmet project skill gaps detected.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {analytics.projectSkillGaps.map((g) => (
                        <Badge key={g.skill} tone="rose">
                          {g.skill} ({g.projectCount} project)
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <p className="font-semibold text-slate-700 mb-1.5">Career Interest Trends</p>
                  {analytics.careerDevelopmentTrends.length === 0 ? (
                    <p className="text-slate-500">No career interests recorded yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {analytics.careerDevelopmentTrends.map((t) => (
                        <Badge key={t.interest} tone="blue">
                          {t.interest}: {t.count}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* HR ROI Intelligence (Configurable Assumptions) */}
          <Card tone="light" padding="lg" className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calculator className="h-5 w-5 text-electric-600" />
                <h4 className="font-display text-base font-bold text-slate-900">
                  HR ROI Intelligence (Configurable Estimates &amp; Assumptions)
                </h4>
              </div>
              <Badge tone="amber">Estimate Model</Badge>
            </div>
            <p className="text-xs text-slate-600">
              Adjust assumptions below to compare estimated external recruiting vs. internal
              upskilling &amp; mobility costs. Figures are planning estimates, not accounting actuals.
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Input
                label="Est. External Hire Cost ($)"
                type="number"
                value={String(externalHireCost)}
                onChange={(e) => setExternalHireCost(Math.max(0, Number(e.target.value)))}
              />
              <Input
                label="Est. Internal Upskill Cost ($)"
                type="number"
                value={String(internalUpskillCost)}
                onChange={(e) => setInternalUpskillCost(Math.max(0, Number(e.target.value)))}
              />
              <Input
                label="External Hire Time (Weeks)"
                type="number"
                min="1"
                value={String(externalHireWeeks)}
                onChange={(e) => setExternalHireWeeks(Math.max(1, Number(e.target.value)))}
              />
              <Input
                label="Internal Transition (Weeks)"
                type="number"
                min="1"
                value={String(internalTransitionWeeks)}
                onChange={(e) => setInternalTransitionWeeks(Math.max(1, Number(e.target.value)))}
              />
              <Input
                label="Roles Filled Internally"
                type="number"
                min="1"
                value={String(rolesFilledInternally)}
                onChange={(e) => setRolesFilledInternally(Math.max(1, Number(e.target.value)))}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-4 rounded-xl bg-slate-50 p-4 text-xs">
              <div>
                <p className="text-slate-500">Estimated External Hiring Cost</p>
                <p className="mt-1 text-lg font-bold text-slate-900">
                  ${estimatedExternalTotal.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Estimated Internal Development Cost</p>
                <p className="mt-1 text-lg font-bold text-electric-600">
                  ${estimatedInternalTotal.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Estimated Net Cost Saved</p>
                <p className="mt-1 text-lg font-bold text-emerald-600">
                  ${estimatedSavings.toLocaleString()}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Estimated Hiring Time Saved</p>
                <p className="mt-1 text-lg font-bold text-violet-600">
                  {estimatedTimeSavedWeeks} Weeks
                </p>
              </div>
            </div>
          </Card>

          {/* Fairness Monitoring & Audit Logs */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card tone="light" padding="lg">
              <div className="flex items-center gap-2 mb-3">
                <ShieldCheck className="h-4 w-4 text-violet-600" />
                <h4 className="font-display text-sm font-bold text-slate-900">
                  Recommendation Distribution Monitoring (Fairness)
                </h4>
              </div>
              <div className="divide-y divide-slate-100 text-xs">
                {analytics.fairnessMonitoring.map((row) => (
                  <div key={row.department} className="flex justify-between py-2">
                    <span className="font-semibold text-slate-800">{row.department}</span>
                    <span className="text-slate-600">
                      Headcount: {row.headcount} · Shortlisted: {row.shortlistedCount}
                    </span>
                  </div>
                ))}
              </div>
            </Card>

            <Card tone="light" padding="lg">
              <h4 className="font-display text-sm font-bold text-slate-900 mb-3">
                Recent Organization Audit Logs
              </h4>
              <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 text-xs">
                {auditLogs.length === 0 ? (
                  <p className="text-slate-500">No audit events recorded yet.</p>
                ) : (
                  auditLogs.slice(0, 15).map((log) => (
                    <div key={log._id} className="py-2">
                      <p className="font-semibold text-slate-800">
                        {log.action} · {log.actorName}
                      </p>
                      {log.details && <p className="text-slate-500">{log.details}</p>}
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};
