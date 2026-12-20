import React, { useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  History,
  MapPin,
  Pencil,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { ConfirmDeleteModal } from '../../components/common/ConfirmDeleteModal';
import { EditReportModal } from '../../components/common/EditReportModal';
import { LocationMapCard } from '../../components/common/LocationMapCard';
import { PriorityBadge } from '../../components/common/PriorityBadge';
import { ProtectedImage } from '../../components/common/ProtectedImage';
import { StatusBadge } from '../../components/common/StatusBadge';
import {
  deleteReportThunk,
  editReportThunk,
  fetchActivityLogs,
  fetchAdminSummary,
  reviewAndAssignThunk,
} from '../../store/slices/reportsSlice';
import {
  DEPARTMENTS,
  ISSUE_CATEGORIES,
  PRIORITIES,
  REPORT_STATUSES,
  ROLES,
} from '../../utils/constants';

function ReviewDecisionPanel({
  activeReport,
  officers,
  onRequestEdit,
  onRequestDelete,
  onActionDone,
}) {
  const dispatch = useDispatch();

  const initialCat =
    activeReport.aiRecommendation?.suggestedCategory || activeReport.category || 'road_damage';
  const initialPri =
    activeReport.aiRecommendation?.suggestedPriority || activeReport.priority || 'Medium';
  const initialDept =
    activeReport.assignedDepartmentId ||
    activeReport.aiRecommendation?.suggestedDepartmentId ||
    'dept_pwd';
  const initialOfficer =
    officers.find((o) => o.id === activeReport.assignedOfficerId) ||
    officers.find((o) => o.departmentId === initialDept) ||
    officers[0];

  const [finalCategory, setFinalCategory] = useState(initialCat);
  const [finalPriority, setFinalPriority] = useState(initialPri);
  const [assignedDepartmentId, setAssignedDepartmentId] = useState(initialDept);
  const [assignedOfficerId, setAssignedOfficerId] = useState(initialOfficer?.id || '');
  const [reviewNote, setReviewNote] = useState('');
  const [actionBanner, setActionBanner] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canReview = [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(
    activeReport.status
  );

  const handleApproveAndAssign = async () => {
    if (!canReview) return;
    setSubmitting(true);
    const res = await dispatch(
      reviewAndAssignThunk({
        reportId: activeReport.id,
        decision: 'Approved',
        finalCategory,
        finalPriority,
        assignedDepartmentId,
        assignedOfficerId: assignedOfficerId || undefined,
        note: reviewNote.trim(),
      })
    );
    setSubmitting(false);

    if (res.error) {
      setActionBanner(res.payload || 'Unable to approve report.');
      return;
    }

    setActionBanner(`Report #${activeReport.id} approved and assigned!`);
    onActionDone();
  };

  const handleReject = async () => {
    if (!canReview) return;
    if (!reviewNote.trim()) {
      setActionBanner('Please enter a rejection reason in the Reviewer Note box.');
      return;
    }
    setSubmitting(true);
    const res = await dispatch(
      reviewAndAssignThunk({
        reportId: activeReport.id,
        decision: 'Rejected',
        note: reviewNote.trim(),
      })
    );
    setSubmitting(false);

    if (res.error) {
      setActionBanner(res.payload || 'Unable to reject report.');
      return;
    }

    setActionBanner(`Report #${activeReport.id} marked as Rejected.`);
    onActionDone();
  };

  const deptOfficers = officers.filter((o) => o.departmentId === assignedDepartmentId);
  const selectableOfficers = deptOfficers.length > 0 ? deptOfficers : officers;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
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
          <h2 className="text-xl font-bold text-slate-900 mt-2">{activeReport.title}</h2>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            {activeReport.area} — {activeReport.address}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onRequestEdit(activeReport)}
            className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-blue-600" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => onRequestDelete(activeReport)}
            className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>

      <p className="text-sm text-slate-700">{activeReport.description}</p>

      <LocationMapCard report={activeReport} heightClass="h-48" />

      {activeReport.mediaUrl && (
        <div className="rounded-xl overflow-hidden border border-slate-200 max-h-52">
          <ProtectedImage
            src={activeReport.mediaUrl}
            alt={activeReport.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}

      {activeReport.aiRecommendation && (
        <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
              <Sparkles className="w-4 h-4 text-blue-600" />
              AI Triage Recommendation (Requires Human Confirmation)
            </span>
            <span className="text-[11px] font-semibold text-blue-700 bg-white px-2.5 py-0.5 rounded-full border border-blue-200">
              Confidence: {Math.round((activeReport.aiRecommendation.confidence || 0.85) * 100)}%
            </span>
          </div>
          <p className="text-xs text-slate-700">{activeReport.aiRecommendation.aiSummary}</p>
          {activeReport.aiRecommendation.duplicateWarning?.reportId && (
            <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                <strong>Potential Duplicate:</strong>{' '}
                {activeReport.aiRecommendation.duplicateWarning.note} (#
                {activeReport.aiRecommendation.duplicateWarning.reportId})
              </span>
            </div>
          )}
        </div>
      )}

      {actionBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {actionBanner}
        </div>
      )}

      {canReview ? (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ClipboardCheck className="w-4 h-4 text-blue-600" />
            Supervisor Decision &amp; Official Assignment
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmed Category
              </label>
              <select
                value={finalCategory}
                onChange={(e) => {
                  const catId = e.target.value;
                  setFinalCategory(catId);
                  const matchedCat = ISSUE_CATEGORIES.find((c) => c.id === catId);
                  if (matchedCat) {
                    setAssignedDepartmentId(matchedCat.defaultDepartment);
                  }
                }}
                className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white"
              >
                {ISSUE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Confirmed Priority
              </label>
              <select
                value={finalPriority}
                onChange={(e) => setFinalPriority(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign Department
              </label>
              <select
                value={assignedDepartmentId}
                onChange={(e) => {
                  const deptId = e.target.value;
                  setAssignedDepartmentId(deptId);
                  const off = officers.find((o) => o.departmentId === deptId);
                  if (off) setAssignedOfficerId(off.id);
                }}
                className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white"
              >
                {DEPARTMENTS.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Assign Officer
              </label>
              <select
                value={assignedOfficerId}
                onChange={(e) => setAssignedOfficerId(e.target.value)}
                className="w-full px-3 py-2 text-xs font-medium rounded-xl border border-slate-200 bg-white"
              >
                {selectableOfficers.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reviewer Note (Required if rejecting)
            </label>
            <textarea
              rows={2}
              value={reviewNote}
              onChange={(e) => setReviewNote(e.target.value)}
              placeholder="Add verification note, edit reason, or rejection justification..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              disabled={submitting}
              onClick={handleApproveAndAssign}
              className="flex-1 sm:flex-none px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              Approve &amp; Assign
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleReject}
              className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-60 border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              Reject Report
            </button>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
          <div className="text-xs text-slate-700">
            <p className="font-bold text-slate-900">
              Human Review Complete: {activeReport.reviewDecision?.decision || activeReport.status}
            </p>
            <p className="text-slate-500 mt-0.5">
              {activeReport.reviewDecision?.note || 'Processed in workflow.'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminReviewPage() {
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id') || '';
  const initialQuery = searchParams.get('q') || '';

  const dispatch = useDispatch();
  const { users } = useSelector((state) => state.auth);
  const { items: reports, auditLogs } = useSelector((state) => state.reports);

  const officers = useMemo(() => users.filter((u) => u.role === ROLES.OFFICER), [users]);

  const [tab, setTab] = useState('PENDING');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [search, setSearch] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState(initialId);
  const [editingReport, setEditingReport] = useState(null);
  const [deletingReport, setDeletingReport] = useState(null);
  const [pageBanner, setPageBanner] = useState('');

  const filteredReports = useMemo(() => {
    const q = search.trim().toLowerCase();
    return reports.filter((r) => {
      const matchesTab =
        tab === 'ALL'
          ? true
          : tab === 'PENDING'
          ? [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(r.status)
          : tab === 'ACTIVE'
          ? [REPORT_STATUSES.ASSIGNED, REPORT_STATUSES.IN_PROGRESS].includes(r.status)
          : r.status === tab;

      const reportDept =
        r.assignedDepartmentId || r.aiRecommendation?.suggestedDepartmentId || '';
      const matchesDept = deptFilter === 'ALL' || reportDept === deptFilter;

      const matchesQ =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.title.toLowerCase().includes(q) ||
        r.area.toLowerCase().includes(q);
      return matchesTab && matchesDept && matchesQ;
    });
  }, [reports, tab, deptFilter, search]);

  const activeReport = reports.find((r) => r.id === selectedId) || filteredReports[0] || null;

  const refreshAdminData = () => {
    dispatch(fetchActivityLogs(ROLES.ADMIN));
    dispatch(fetchAdminSummary());
  };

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
      setPageBanner(res.payload || 'Failed to edit report.');
      return;
    }
    refreshAdminData();
    setPageBanner(`Report #${editingReport.id} updated.`);
    setEditingReport(null);
  };

  const handleConfirmDelete = async (reason) => {
    if (!deletingReport) return;
    const deletedId = deletingReport.id;
    const res = await dispatch(deleteReportThunk({ reportId: deletedId, reason }));
    if (res.error) {
      setPageBanner(res.payload || 'Failed to delete report.');
      return;
    }
    refreshAdminData();
    setPageBanner(`Report #${deletedId} deleted and logged in Audit History.`);
    setDeletingReport(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Supervisor Review &amp; Assignment
        </h1>
        <p className="text-sm text-slate-500 mt-0.5">
          Approve, edit, delete, or assign live reports with full MongoDB audit logging
        </p>
      </div>

      {pageBanner && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800 flex items-center justify-between">
          <span>{pageBanner}</span>
          <button
            type="button"
            onClick={() => setPageBanner('')}
            className="text-blue-600 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'PENDING', label: 'Pending Review' },
            { id: 'ACTIVE', label: 'Assigned / In Progress' },
            { id: REPORT_STATUSES.RESOLVED, label: 'Resolved' },
            { id: REPORT_STATUSES.REJECTED, label: 'Rejected' },
            { id: 'ALL', label: 'All Reports' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                tab === t.id
                  ? 'bg-[#1D63ED] text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white text-slate-700"
          >
            <option value="ALL">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.shortName}
              </option>
            ))}
          </select>

          <div className="relative flex-1 sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, title, area..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 civic-card p-4 space-y-2.5 max-h-[620px] overflow-y-auto">
          {filteredReports.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No reports in this view.
            </div>
          ) : (
            filteredReports.map((r) => {
              const isSelected = activeReport?.id === r.id;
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
                    {r.area} • Citizen: {r.reporterName}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 civic-card p-5 sm:p-6">
          {!activeReport ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Select a report from the queue to review.
            </div>
          ) : (
            <ReviewDecisionPanel
              key={`${activeReport.id}-${activeReport.updatedAt}`}
              activeReport={activeReport}
              officers={officers}
              onRequestEdit={(rep) => setEditingReport(rep)}
              onRequestDelete={(rep) => setDeletingReport(rep)}
              onActionDone={refreshAdminData}
            />
          )}
        </div>
      </div>

      {/* Audit Log Section */}
      <div className="civic-card p-5">
        <div className="flex items-center gap-2 mb-4">
          <History className="w-4 h-4 text-blue-600" />
          <h2 className="text-base font-bold text-slate-900">
            Audit Log (Edits, Updates, Assignments &amp; Deletions)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="pb-2.5 font-semibold">Timestamp</th>
                <th className="pb-2.5 font-semibold">Report</th>
                <th className="pb-2.5 font-semibold">Actor</th>
                <th className="pb-2.5 font-semibold">Action</th>
                <th className="pb-2.5 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    No audit records yet.
                  </td>
                </tr>
              ) : (
                auditLogs.slice(0, 15).map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 text-slate-500 whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-3 font-bold text-blue-600">#{log.reportId}</td>
                    <td className="py-2.5 pr-3 font-medium text-slate-800">{log.actorName}</td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={`px-2 py-0.5 rounded-md font-semibold ${
                          log.action === 'REPORT_DELETED'
                            ? 'bg-rose-50 text-rose-700'
                            : log.action === 'REPORT_EDITED'
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-600">{log.details}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingReport && (
        <EditReportModal
          report={editingReport}
          role={ROLES.ADMIN}
          officers={officers}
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
