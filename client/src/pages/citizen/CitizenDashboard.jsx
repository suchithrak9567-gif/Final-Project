import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  FileText,
  MapPin,
  Plus,
  Sparkles,
} from 'lucide-react';
import { CityMapPreview } from '../../components/common/CityMapPreview';
import { RecentChangesFeed } from '../../components/common/RecentChangesFeed';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import { getCategoryMeta, REPORT_STATUSES } from '../../utils/constants';

export function CitizenDashboard() {
  const { user } = useSelector((state) => state.auth);
  const { items: allReports, auditLogs } = useSelector((state) => state.reports);
  const notifications = useSelector((state) => state.notifications.items);
  const navigate = useNavigate();

  // Citizens see only their own reports (privacy rule from Backend/Privacy MVP rules)
  const myReports = allReports.filter((r) => r.reporterId === user?.id);

  const myRecentChanges = useMemo(
    () =>
      auditLogs.filter(
        (l) =>
          l.reporterId === user?.id &&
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
    [auditLogs, user]
  );

  const inProgressCount = myReports.filter((r) =>
    [
      REPORT_STATUSES.SUBMITTED,
      REPORT_STATUSES.UNDER_REVIEW,
      REPORT_STATUSES.ASSIGNED,
      REPORT_STATUSES.IN_PROGRESS,
    ].includes(r.status)
  ).length;

  const resolvedCount = myReports.filter((r) => r.status === REPORT_STATUSES.RESOLVED).length;
  const firstName = user?.name?.split(' ')[0] || 'Citizen';

  return (
    <div className="space-y-6">
      {/* Header Row matching Mockup #2 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Welcome back, {firstName}!
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">Together for a better city</p>
        </div>
        <Link
          to="/report-issue"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition-colors"
        >
          <Plus className="w-4 h-4" />
          Report Issue
        </Link>
      </div>

      {/* 3 KPI Summary Cards matching Mockup #2 */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={FileText}
          value={myReports.length}
          label="My Reports"
          iconBg="bg-blue-50 text-blue-600"
        />
        <StatCard
          icon={Clock}
          value={inProgressCount}
          label="Active / In Progress"
          iconBg="bg-amber-50 text-amber-600"
        />
        <StatCard
          icon={CheckCircle2}
          value={resolvedCount}
          label="Resolved"
          iconBg="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Map + Recent Activity Grid matching Mockup #2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 civic-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">My Reported Locations</h2>
              <p className="text-xs text-slate-500">
                Click any pin to inspect current status
              </p>
            </div>
            <Link
              to="/track-complaints"
              className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1"
            >
              Track all <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <CityMapPreview
            reports={myReports}
            heightClass="h-72"
            onSelectReport={(report) => navigate(`/track-complaints?id=${report.id}`)}
          />
        </div>

        <div className="lg:col-span-5 civic-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900">Recent Activity</h2>
            <Link
              to="/notifications"
              className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-0.5"
            >
              View All <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3 flex-1">
            {notifications.slice(0, 4).map((item) => {
              const dotClass =
                item.type === 'success'
                  ? 'bg-emerald-500'
                  : item.type === 'warning'
                  ? 'bg-amber-500'
                  : 'bg-blue-600';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    navigate(
                      item.reportId ? `/track-complaints?id=${item.reportId}` : '/notifications'
                    )
                  }
                  className="w-full text-left p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 transition-all flex items-start gap-3 cursor-pointer"
                >
                  <span className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dotClass}`} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-800 leading-snug">
                      {item.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                      {item.description}
                    </p>
                    <span className="text-[11px] text-slate-400 mt-1 block">
                      {new Date(item.createdAt).toLocaleString()}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent Submissions Quick Table */}
      <div className="civic-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">Recent Reports</h2>
          <Link
            to="/track-complaints"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            View detailed timeline →
          </Link>
        </div>

        {myReports.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500">
            You haven&apos;t submitted any civic issues yet.{' '}
            <Link to="/report-issue" className="text-blue-600 font-semibold hover:underline">
              Report your first issue
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {myReports.slice(0, 4).map((report) => {
              const cat = getCategoryMeta(report.category);
              return (
                <div
                  key={report.id}
                  onClick={() => navigate(`/track-complaints?id=${report.id}`)}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:bg-slate-50/70 px-2 rounded-xl transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-slate-400">#{report.id}</span>
                      <span className="text-sm font-semibold text-slate-900">{report.title}</span>
                      <span
                        className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${cat.pill}`}
                      >
                        {cat.label}
                      </span>
                      {(report.isEdited || report.lastAction === 'Updated') && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                          {report.isEdited ? 'Edited' : 'Updated'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {report.area} • {report.address}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {report.aiRecommendation && (
                      <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-blue-600 bg-blue-50 px-2 py-0.5 rounded-md font-medium">
                        <Sparkles className="w-3 h-3" />
                        AI Triaged
                      </span>
                    )}
                    <StatusBadge status={report.status} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Edits, Updates & Deletions Feed */}
      <RecentChangesFeed
        logs={myRecentChanges}
        title="Recent Edits, Updates & Deletions"
        emptyText="No edits, updates, or deletions on your reports yet."
      />
    </div>
  );
}
