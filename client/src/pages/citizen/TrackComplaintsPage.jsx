import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  Filter,
  MapPin,
  Pencil,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../../components/common/ConfirmDeleteModal';
import { EditReportModal } from '../../components/common/EditReportModal';
import { LocationMapCard } from '../../components/common/LocationMapCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { ProtectedImage } from '../../components/common/ProtectedImage';
import { RecentChangesFeed } from '../../components/common/RecentChangesFeed';
import { StatusBadge } from '../../components/common/StatusBadge';
import { fetchNotifications } from '../../store/slices/notificationsSlice';
import {
  deleteReportThunk,
  editReportThunk,
  fetchActivityLogs,
} from '../../store/slices/reportsSlice';
import {
  DEPARTMENTS,
  getCategoryMeta,
  REPORT_STATUSES,
  ROLES,
} from '../../utils/constants';

export function TrackComplaintsPage() {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';
  const initialId = searchParams.get('id') || '';

  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const { items: allReports, auditLogs } = useSelector((state) => state.reports);

  const myReports = useMemo(
    () => allReports.filter((r) => r.reporterId === user?.id),
    [allReports, user]
  );

  const myActivityLogs = useMemo(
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

  const [search, setSearch] = useState(initialQuery);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedId, setSelectedId] = useState(initialId || '');
  const [editingReport, setEditingReport] = useState(null);
  const [deletingReport, setDeletingReport] = useState(null);
  const [feedbackBanner, setFeedbackBanner] = useState('');

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myReports.filter((r) => {
      const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
      const matchesQuery =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [myReports, search, statusFilter]);

  const activeReport =
    filteredReports.find((r) => r.id === selectedId) || filteredReports[0] || null;

  const canModifyReport =
    activeReport &&
    [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(activeReport.status);

  const formatTimestamp = (iso) => {
    try {
      return new Date(iso).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const assignedDept = DEPARTMENTS.find(
    (d) => d.id === activeReport?.assignedDepartmentId
  );

  const handleSaveEdit = async (updates, editSummary) => {
    if (!editingReport) return;
    const res = await dispatch(
      editReportThunk({
        reportId: editingReport.id,
        updates,
        editSummary,
      })
    );
    if (res.error) {
      setFeedbackBanner(res.payload || 'Failed to edit report.');
      return;
    }
    dispatch(fetchActivityLogs(ROLES.CITIZEN));
    dispatch(fetchNotifications());
    setFeedbackBanner(`Report #${editingReport.id} updated.`);
    setEditingReport(null);
  };

  const handleConfirmDelete = async (reason) => {
    if (!deletingReport) return;
    const deletedId = deletingReport.id;
    const res = await dispatch(deleteReportThunk({ reportId: deletedId, reason }));
    if (res.error) {
      setFeedbackBanner(res.payload || 'Failed to delete report.');
      return;
    }
    dispatch(fetchActivityLogs(ROLES.CITIZEN));
    dispatch(fetchNotifications());
    setFeedbackBanner(`Report #${deletedId} was deleted.`);
    setDeletingReport(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Track Your Complaints
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Check real-time status, edit or delete pending reports, and review recent updates
        </p>
      </div>

      {feedbackBanner && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800 flex items-center justify-between">
          <span>{feedbackBanner}</span>
          <button
            type="button"
            onClick={() => setFeedbackBanner('')}
            className="text-blue-600 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Split Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 civic-card p-4 sm:p-5 space-y-4">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by ID, title, or area..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>

            <div className="relative">
              <Filter className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="pl-8 pr-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              >
                <option value="ALL">All Statuses</option>
                {Object.values(REPORT_STATUSES).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredReports.length === 0 ? (
              <div className="text-center py-10 text-sm text-slate-500">
                No complaints submitted yet.
              </div>
            ) : (
              filteredReports.map((r) => {
                const isSelected = activeReport?.id === r.id;
                const cat = getCategoryMeta(r.category);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 ring-2 ring-blue-500/15'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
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
                    <div className="flex items-center justify-between gap-2 mt-2 text-xs text-slate-500">
                      <span>{cat.label} • {r.area}</span>
                      <span>{new Date(r.updatedAt || r.createdAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Detailed Timeline & Report Summary */}
        <div className="lg:col-span-7 civic-card p-5 sm:p-6">
          {!activeReport ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Select a report on the left to view its progress timeline.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-md">
                      #{activeReport.id}
                    </span>
                    <PriorityBadge priority={activeReport.priority} />
                    <StatusBadge status={activeReport.status} />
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

                <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                  {canModifyReport && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingReport(activeReport)}
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 text-blue-600" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingReport(activeReport)}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Delete
                      </button>
                    </div>
                  )}

                  {assignedDept && (
                    <div className="text-left sm:text-right bg-slate-50 px-3 py-2 rounded-xl border border-slate-200">
                      <p className="text-[11px] text-slate-400 font-semibold uppercase">
                        Assigned Department
                      </p>
                      <p className="text-xs font-bold text-slate-800">{assignedDept.name}</p>
                      {activeReport.assignedOfficerName && (
                        <p className="text-[11px] text-slate-500">
                          Officer: {activeReport.assignedOfficerName}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <p className="text-sm text-slate-700 leading-relaxed">{activeReport.description}</p>

              <LocationMapCard report={activeReport} heightClass="h-52" />

              {activeReport.mediaUrl && (
                <div className="rounded-xl overflow-hidden border border-slate-200 max-h-56">
                  <ProtectedImage
                    src={activeReport.mediaUrl}
                    alt={activeReport.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {activeReport.aiRecommendation && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      AI Triage Summary (Suggestion)
                    </span>
                    {activeReport.reviewDecision ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Human Review: {activeReport.reviewDecision.decision}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                        <Clock className="w-3.5 h-3.5" />
                        Awaiting Supervisor Approval
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600">{activeReport.aiRecommendation.aiSummary}</p>
                </div>
              )}

              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-4">Status Timeline</h3>
                <div className="space-y-4 relative pl-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {activeReport.statusHistory.map((item, index) => {
                    const isLast = index === activeReport.statusHistory.length - 1;
                    return (
                      <div key={`${item.createdAt}-${index}`} className="relative">
                        <span
                          className={`absolute -left-6 top-0.5 w-6 h-6 rounded-full flex items-center justify-center border-2 ${
                            isLast
                              ? 'bg-blue-600 border-blue-200 text-white'
                              : 'bg-emerald-500 border-emerald-100 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        </span>
                        <div className="bg-white border border-slate-100 rounded-xl p-3.5 shadow-2xs">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <p className="text-sm font-bold text-slate-900">{item.title}</p>
                            <span className="text-[11px] text-slate-400">
                              {formatTimestamp(item.createdAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{item.note}</p>
                          <p className="text-[11px] text-slate-400 mt-1.5">
                            Updated by <strong className="text-slate-600">{item.updatedBy}</strong>
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <RecentChangesFeed
        logs={myActivityLogs}
        title="My Edits, Status Updates & Deleted Reports"
        emptyText="No edits, updates, or deleted report events recorded yet."
      />

      {editingReport && (
        <EditReportModal
          report={editingReport}
          role={ROLES.CITIZEN}
          onClose={() => setEditingReport(null)}
          onSave={handleSaveEdit}
        />
      )}

      {deletingReport && (
        <ConfirmDeleteModal
          report={deletingReport}
          onClose={() => setDeletingReport(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}
