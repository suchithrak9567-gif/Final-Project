import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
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
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
} from 'lucide-react';
import { CityMapPreview } from '../../components/common/CityMapPreview';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { RecentChangesFeed } from '../../components/common/RecentChangesFeed';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { DEPARTMENTS, ISSUE_CATEGORIES, REPORT_STATUSES } from '../../utils/constants';

export function AdminDashboard() {
  const { items: reports, auditLogs, adminSummary } = useSelector((state) => state.reports);
  const navigate = useNavigate();

  const stats = useMemo(() => {
    if (adminSummary?.counts && reports.length === 0) {
      return adminSummary.counts;
    }
    const total = reports.length;
    const inProgress = reports.filter((r) =>
      [REPORT_STATUSES.ASSIGNED, REPORT_STATUSES.IN_PROGRESS].includes(r.status)
    ).length;
    const resolved = reports.filter((r) => r.status === REPORT_STATUSES.RESOLVED).length;
    const pendingReview = reports.filter((r) =>
      [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(r.status)
    ).length;

    return { total, inProgress, resolved, pendingReview };
  }, [reports, adminSummary]);

  const categoryChartData = useMemo(() => {
    return ISSUE_CATEGORIES.map((cat) => ({
      name: cat.shortLabel,
      value: reports.filter((r) => r.category === cat.id).length || 0,
      color: cat.color,
    }));
  }, [reports]);

  const departmentChartData = useMemo(() => {
    return DEPARTMENTS.map((dept) => ({
      name: dept.shortName,
      performance: dept.performance,
    }));
  }, []);

  const pendingQueue = reports.filter((r) =>
    [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(r.status)
  );

  const recentChanges = useMemo(
    () =>
      auditLogs.filter((l) =>
        [
          'REPORT_EDITED',
          'REPORT_DELETED',
          'STATUS_UPDATED',
          'PROGRESS_UPDATED',
          'REVIEW_APPROVED_AND_ASSIGNED',
          'REVIEW_EDITED_AND_ASSIGNED',
          'REVIEW_REJECTED',
        ].includes(l.action)
      ),
    [auditLogs]
  );

  return (
    <div className="space-y-6">
      {/* Header matching Mockup #6 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Manage complaints, review AI recommendations, and monitor department progress
          </p>
        </div>
        <Link
          to="/admin/review"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <ClipboardCheck className="w-4 h-4" />
          Review Queue ({stats.pendingReview})
        </Link>
      </div>

      {/* 4 KPI Cards matching Mockup #6 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          value={stats.total}
          label="Total Reports"
          iconBg="bg-blue-50 text-blue-600"
        />
        <StatCard
          icon={Clock}
          value={stats.inProgress}
          label="Assigned / In Progress"
          iconBg="bg-orange-50 text-orange-600"
        />
        <StatCard
          icon={CheckCircle2}
          value={stats.resolved}
          label="Resolved"
          iconBg="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          icon={AlertCircle}
          value={stats.pendingReview}
          label="Pending Review"
          iconBg="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Charts Grid matching Mockup #6 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Donut Chart: Issues by Type */}
        <div className="lg:col-span-5 civic-card p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">Issues by Type</h2>
          <p className="text-xs text-slate-500 mb-4">Distribution across MVP categories</p>
          <div className="h-60 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryChartData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {categoryChartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
            {categoryChartData.map((c) => (
              <div key={c.name} className="flex items-center justify-between text-xs px-1">
                <span className="flex items-center gap-2 text-slate-600">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: c.color }}
                  />
                  {c.name}
                </span>
                <span className="font-bold text-slate-900">{c.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bar Chart: Department Performance */}
        <div className="lg:col-span-7 civic-card p-5">
          <h2 className="text-base font-bold text-slate-900 mb-1">Department Performance</h2>
          <p className="text-xs text-slate-500 mb-4">Resolution &amp; SLA score (%)</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departmentChartData} barSize={42}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} unit="%" />
                <Tooltip formatter={(v) => [`${v}%`, 'Performance']} />
                <Bar dataKey="performance" fill="#1D63ED" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pending Human Review Queue + City Map Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 civic-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Awaiting Supervisor Review
              </h2>
              <p className="text-xs text-slate-500">
                AI suggestions must be approved or edited before department assignment
              </p>
            </div>
            <Link
              to="/admin/review"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              Open Queue →
            </Link>
          </div>

          {pendingQueue.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              All incoming reports have been reviewed.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingQueue.map((r) => (
                <div
                  key={r.id}
                  onClick={() => navigate(`/admin/review?id=${r.id}`)}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 cursor-pointer hover:bg-slate-50 px-2 rounded-xl transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-blue-600">#{r.id}</span>
                      <span className="text-sm font-semibold text-slate-900">{r.title}</span>
                      {r.isEdited && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700">
                          Edited
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {r.area} • Reported by {r.reporterName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <PriorityBadge priority={r.aiRecommendation?.suggestedPriority || r.priority} />
                    <StatusBadge status={r.status} size="xs" />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 civic-card p-5 space-y-3">
          <h2 className="text-base font-bold text-slate-900">City Issue Overview</h2>
          <CityMapPreview
            reports={reports}
            heightClass="h-60"
            onSelectReport={(report) => navigate(`/admin/review?id=${report.id}`)}
          />
        </div>
      </div>

      {/* Live Edits, Updates & Deletions Feed */}
      <RecentChangesFeed logs={recentChanges} />
    </div>
  );
}
