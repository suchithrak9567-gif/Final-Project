import React from 'react';
import { History, Pencil, RefreshCw, Trash2 } from 'lucide-react';

const ACTION_BADGE_MAP = {
  REPORT_EDITED: {
    label: 'Edited',
    classes: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    Icon: Pencil,
  },
  REPORT_DELETED: {
    label: 'Deleted',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: Trash2,
  },
  STATUS_UPDATED: {
    label: 'Updated',
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    Icon: RefreshCw,
  },
  PROGRESS_UPDATED: {
    label: 'Updated',
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    Icon: RefreshCw,
  },
  REVIEW_APPROVED_AND_ASSIGNED: {
    label: 'Assigned',
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Icon: RefreshCw,
  },
  REVIEW_EDITED_AND_ASSIGNED: {
    label: 'Edited & Assigned',
    classes: 'bg-blue-50 text-blue-700 border-blue-200',
    Icon: Pencil,
  },
  REVIEW_REJECTED: {
    label: 'Rejected',
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    Icon: Trash2,
  },
};

/**
 * Displays recent edits, deletions, and updates across Citizen, Admin, and Officer views.
 */
export function RecentChangesFeed({
  logs = [],
  title = 'Recent Edits, Updates & Deletions',
  emptyText = 'No recent edits, updates, or deletions yet.',
}) {
  return (
    <div className="civic-card p-5">
      <div className="flex items-center gap-2 mb-4">
        <History className="w-4 h-4 text-blue-600" />
        <h2 className="text-base font-bold text-slate-900">{title}</h2>
      </div>

      {logs.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">{emptyText}</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {logs.slice(0, 8).map((log) => {
            const cfg = ACTION_BADGE_MAP[log.action] || {
              label: log.action,
              classes: 'bg-slate-100 text-slate-700 border-slate-200',
              Icon: RefreshCw,
            };
            const Icon = cfg.Icon;
            return (
              <div
                key={log.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${cfg.classes}`}
                    >
                      <Icon className="w-3 h-3" />
                      {cfg.label}
                    </span>
                    <span className="text-xs font-bold text-blue-600">#{log.reportId}</span>
                    {log.reportTitle && (
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {log.reportTitle}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{log.details}</p>
                </div>
                <div className="text-left sm:text-right shrink-0">
                  <p className="text-[11px] font-semibold text-slate-700">{log.actorName}</p>
                  <p className="text-[11px] text-slate-400">
                    {new Date(log.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
