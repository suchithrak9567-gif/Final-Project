import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  MapPin,
  MessageSquarePlus,
  Wrench,
} from 'lucide-react';
import { LocationMapCard } from '../../components/common/LocationMapCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { ProtectedImage } from '../../components/common/ProtectedImage';
import { RecentChangesFeed } from '../../components/common/RecentChangesFeed';
import { StatCard } from '../../components/common/StatCard';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  fetchActivityLogs,
  updateStatusByOfficerThunk,
} from '../../store/slices/reportsSlice';
import {
  ALLOWED_STATUS_TRANSITIONS,
  DEPARTMENTS,
  REPORT_STATUSES,
  ROLES,
} from '../../utils/constants';

export function OfficerDashboard() {
  const [searchParams] = useSearchParams();
  const qParam = (searchParams.get('q') || '').toLowerCase();

  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: allReports, auditLogs } = useSelector((state) => state.reports);

  const [queueTab, setQueueTab] = useState('ALL');
  const [selectedId, setSelectedId] = useState('');
  const [note, setNote] = useState('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const deptReports = useMemo(() => {
    return allReports.filter((r) => {
      const isAssigned =
        r.assignedOfficerId === user?.id ||
        (user?.departmentId && r.assignedDepartmentId === user.departmentId);
      const isIncomingForDept =
        user?.departmentId &&
        [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(r.status) &&
        r.aiRecommendation?.suggestedDepartmentId === user.departmentId;

      const matchesQ =
        !qParam ||
        r.id.toLowerCase().includes(qParam) ||
        r.title.toLowerCase().includes(qParam) ||
        r.area.toLowerCase().includes(qParam);

      return (isAssigned || isIncomingForDept) && matchesQ;
    });
  }, [allReports, user, qParam]);

  const assignedOnly = useMemo(
    () =>
      deptReports.filter((r) =>
        [
          REPORT_STATUSES.ASSIGNED,
          REPORT_STATUSES.IN_PROGRESS,
          REPORT_STATUSES.RESOLVED,
        ].includes(r.status)
      ),
    [deptReports]
  );

  const incomingPending = useMemo(
    () =>
      deptReports.filter((r) =>
        [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(r.status)
      ),
    [deptReports]
  );

  const visibleQueue =
    queueTab === 'ASSIGNED'
      ? assignedOnly
      : queueTab === 'INCOMING'
      ? incomingPending
      : deptReports;

  const deptActivityLogs = useMemo(() => {
    return auditLogs.filter((l) =>
      [
        'REPORT_EDITED',
        'REPORT_DELETED',
        'STATUS_UPDATED',
        'PROGRESS_UPDATED',
        'REVIEW_APPROVED_AND_ASSIGNED',
        'REVIEW_EDITED_AND_ASSIGNED',
      ].includes(l.action)
    );
  }, [auditLogs]);

  const activeReport =
    visibleQueue.find((r) => r.id === selectedId) || visibleQueue[0] || null;

  const isPendingAdminReview =
    activeReport &&
    [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(activeReport.status);

  const allowedNextStatuses = activeReport
    ? ALLOWED_STATUS_TRANSITIONS[activeReport.status] || []
    : [];

  const dept = DEPARTMENTS.find((d) => d.id === user?.departmentId);

  const handleUpdateStatus = async (nextStatus) => {
    if (!activeReport) return;
    if (!note.trim()) {
      setFeedback('Please enter a progress or resolution note before updating.');
      return;
    }

    setSubmitting(true);
    const res = await dispatch(
      updateStatusByOfficerThunk({
        reportId: activeReport.id,
        nextStatus: nextStatus || undefined,
        note: note.trim(),
      })
    );
    setSubmitting(false);

    if (res.error) {
      setFeedback(res.payload || 'Unable to update report.');
      return;
    }

    dispatch(fetchActivityLogs(ROLES.OFFICER));
    setNote('');
    setFeedback(
      nextStatus
        ? `Updated #${activeReport.id} to ${nextStatus}.`
        : `Added progress update to #${activeReport.id}.`
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Department Officer Workspace
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          {dept ? dept.name : 'Assigned Department'} • View incoming citizen issues, assigned
          cases, and resolution progress
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <StatCard
          icon={Eye}
          value={incomingPending.length}
          label="Incoming (Pending Admin)"
          iconBg="bg-amber-50 text-amber-600"
        />
        <StatCard
          icon={ClipboardList}
          value={assignedOnly.length}
          label="Assigned Cases"
          iconBg="bg-blue-50 text-blue-600"
        />
        <StatCard
          icon={Wrench}
          value={
            assignedOnly.filter((r) => r.status === REPORT_STATUSES.IN_PROGRESS).length
          }
          label="In Progress"
          iconBg="bg-orange-50 text-orange-600"
        />
        <StatCard
          icon={CheckCircle2}
          value={assignedOnly.filter((r) => r.status === REPORT_STATUSES.RESOLVED).length}
          label="Resolved"
          iconBg="bg-emerald-50 text-emerald-600"
        />
      </div>

      {/* Queue Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'ALL', label: `All Dept Reports (${deptReports.length})` },
          { id: 'INCOMING', label: `Incoming Awaiting Admin (${incomingPending.length})` },
          { id: 'ASSIGNED', label: `Assigned to Work (${assignedOnly.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setQueueTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
              queueTab === t.id
                ? 'bg-[#1D63ED] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 civic-card p-4 space-y-2.5 max-h-[560px] overflow-y-auto">
          {visibleQueue.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              No reports in this department view yet.
            </div>
          ) : (
            visibleQueue.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  setSelectedId(r.id);
                  setFeedback('');
                }}
                className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                  activeReport?.id === r.id
                    ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-blue-600">#{r.id}</span>
                    {(r.isEdited || r.lastAction === 'Updated') && (
                      <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-semibold">
                        {r.isEdited ? 'Edited' : 'Updated'}
                      </span>
                    )}
                  </div>
                  <StatusBadge status={r.status} size="xs" />
                </div>
                <h3 className="text-sm font-bold text-slate-900 mt-1">{r.title}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {r.area} • Priority: {r.priority}
                </p>
              </button>
            ))
          )}
        </div>

        {/* Case Action Panel */}
        <div className="lg:col-span-7 civic-card p-5 sm:p-6">
          {!activeReport ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Select a report to view details or update its progress.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
                    #{activeReport.id}
                  </span>
                  <StatusBadge status={activeReport.status} />
                  <PriorityBadge priority={activeReport.priority} />
                  {activeReport.isEdited && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-[11px] font-semibold">
                      Edited
                    </span>
                  )}
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-2">
                  {activeReport.title}
                </h2>
                <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {activeReport.area} — {activeReport.address}
                </p>
              </div>

              <p className="text-sm text-slate-700">{activeReport.description}</p>

              <LocationMapCard report={activeReport} heightClass="h-48" />

              {activeReport.mediaUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-200 max-h-48">
                  <ProtectedImage
                    src={activeReport.mediaUrl}
                    alt={activeReport.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {feedback && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800">
                  {feedback}
                </div>
              )}

              {isPendingAdminReview ? (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <p className="font-bold">Incoming Issue — Awaiting Admin Approval</p>
                  <p className="text-amber-800">
                    This citizen report was suggested for your department. Once an Admin/Supervisor
                    approves and assigns it, you can add field updates and mark it resolved here.
                  </p>
                </div>
              ) : allowedNextStatuses.length > 0 ? (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <label className="block text-xs font-bold text-slate-800">
                    Action / Resolution Note
                  </label>
                  <textarea
                    rows={3}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Record field inspection details, repair actions, or completion summary..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  />
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => handleUpdateStatus(null)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <MessageSquarePlus className="w-4 h-4 text-blue-600" />
                      Add Progress Update
                    </button>
                    {allowedNextStatuses.map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleUpdateStatus(nextSt)}
                        className={`px-4 py-2.5 rounded-xl text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                          nextSt === REPORT_STATUSES.RESOLVED
                            ? 'bg-emerald-600 hover:bg-emerald-700'
                            : 'bg-[#1D63ED] hover:bg-blue-700'
                        }`}
                      >
                        {nextSt === REPORT_STATUSES.RESOLVED ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Clock className="w-4 h-4" />
                        )}
                        Mark as {nextSt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  This report has reached its final status ({activeReport.status}).
                </div>
              )}

              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Progress History
                </h3>
                <div className="space-y-2.5">
                  {activeReport.statusHistory.map((h, i) => (
                    <div
                      key={`${h.createdAt}-${i}`}
                      className="p-3 rounded-xl bg-white border border-slate-100 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{h.title}</span>
                        <span className="text-slate-400">
                          {new Date(h.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-1">{h.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <RecentChangesFeed
        logs={deptActivityLogs}
        title="Department Edits, Updates & Deleted Reports"
        emptyText="No recent edits, updates, or deletions in your department."
      />
    </div>
  );
}
