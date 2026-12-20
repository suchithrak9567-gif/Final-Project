import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  BrainCircuit,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  Gauge,
  MapPin,
  ShieldCheck,
} from 'lucide-react';
import { DEPARTMENTS, ISSUE_CATEGORIES, REPORT_STATUSES } from '../../utils/constants';

export function AiWorkflowMonitorPage() {
  const reports = useSelector((state) => state.reports.items);
  const [selectedId, setSelectedId] = useState(reports[0]?.id || '');

  const report = reports.find((r) => r.id === selectedId) || reports[0] || null;

  if (!report) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            AI Agent Workflow
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live agent processing flow &amp; mandatory human supervisor gate
          </p>
        </div>
        <div className="civic-card p-10 text-center text-sm text-slate-500">
          No citizen reports submitted yet. Once a citizen submits an issue, its triage flow will
          appear here.
        </div>
      </div>
    );
  }

  const isReviewed =
    ![REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(report.status);
  const progressPercent = isReviewed ? 100 : 75;

  const suggestedCat = ISSUE_CATEGORIES.find(
    (c) => c.id === (report?.aiRecommendation?.suggestedCategory || report?.category)
  );
  const suggestedDept = DEPARTMENTS.find(
    (d) => d.id === report?.aiRecommendation?.suggestedDepartmentId
  );

  const stages = [
    {
      name: 'Triage Agent',
      subtitle: report?.aiRecommendation
        ? `Summary generated (${suggestedCat?.label || 'Categorized'})`
        : 'Analyzing the issue...',
      icon: BrainCircuit,
      status: 'done',
    },
    {
      name: 'Vision Agent',
      subtitle: report?.mediaUrl
        ? 'Image attachment verified (MVP validated upload)'
        : 'No image uploaded — text triage used',
      icon: Eye,
      status: 'done',
    },
    {
      name: 'Location Agent',
      subtitle: report?.aiRecommendation?.duplicateWarning
        ? `Duplicate alert flagged (#${report.aiRecommendation.duplicateWarning.reportId})`
        : `Location context checked (${report?.area})`,
      icon: MapPin,
      status: 'done',
    },
    {
      name: 'Department Agent',
      subtitle: `Recommended: ${suggestedDept?.name || 'Routing rule matched'}`,
      icon: Building2,
      status: 'done',
    },
    {
      name: 'Priority Agent',
      subtitle: `Suggested Priority: ${
        report?.aiRecommendation?.suggestedPriority || report?.priority || 'Medium'
      }`,
      icon: Gauge,
      status: 'done',
    },
    {
      name: 'Supervisor Agent (Human Gate)',
      subtitle: isReviewed
        ? `Reviewed (${report?.reviewDecision?.decision || report?.status})`
        : 'Awaiting mandatory human review...',
      icon: ShieldCheck,
      status: isReviewed ? 'done' : 'active',
    },
  ];

  // SVG Ring math
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPercent / 100) * circumference;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            AI Agent Workflow
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Live agent processing flow &amp; mandatory human supervisor gate
          </p>
        </div>

        <select
          value={report?.id || ''}
          onChange={(e) => setSelectedId(e.target.value)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 shadow-2xs"
        >
          {reports.map((r) => (
            <option key={r.id} value={r.id}>
              #{r.id} — {r.title}
            </option>
          ))}
        </select>
      </div>

      {/* Main Split Card matching Mockup #7 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Pipeline List */}
        <div className="lg:col-span-7 civic-card p-5 sm:p-6 space-y-3">
          {stages.map((stage) => {
            const Icon = stage.icon;
            const isActive = stage.status === 'active';
            return (
              <div
                key={stage.name}
                className={`p-4 rounded-xl border flex items-center justify-between gap-4 transition-all ${
                  isActive
                    ? 'bg-blue-50/70 border-blue-300 shadow-2xs'
                    : 'bg-white border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isActive
                        ? 'bg-[#1D63ED] text-white'
                        : 'bg-emerald-50 text-emerald-600'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900">{stage.name}</h3>
                    <p className="text-xs text-slate-500 truncate">{stage.subtitle}</p>
                  </div>
                </div>

                {isActive ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200 shrink-0">
                    <Clock className="w-3.5 h-3.5" />
                    Pending
                  </span>
                ) : (
                  <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                )}
              </div>
            );
          })}
        </div>

        {/* Right Current Status Ring matching Mockup #7 */}
        <div className="lg:col-span-5 civic-card p-6 flex flex-col items-center text-center space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Current Status</h2>
            <span
              className={`mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                isReviewed
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-blue-50 text-blue-700'
              }`}
            >
              {isReviewed ? 'Review Completed' : 'In Progress • Human Review Gate'}
            </span>
          </div>

          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg className="w-40 h-40 -rotate-90" viewBox="0 0 140 140">
              <circle
                cx="70"
                cy="70"
                r={radius}
                stroke="#E2E8F0"
                strokeWidth="12"
                fill="none"
              />
              <circle
                cx="70"
                cy="70"
                r={radius}
                stroke={isReviewed ? '#16A34A' : '#1D63ED'}
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-500"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold text-slate-900">
                {progressPercent}%
              </span>
              <span className="text-[11px] text-slate-400 font-medium">
                {isReviewed ? 'Approved' : 'Awaiting Review'}
              </span>
            </div>
          </div>

          <div className="w-full p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-1.5">
            <p className="text-xs font-bold text-slate-800">
              AI Output Notice (NFR-08)
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              All triage, priority, and department outputs are recommendations only. Official
              assignment requires supervisor approval.
            </p>
          </div>

          {!isReviewed && report && (
            <Link
              to={`/admin/review?id=${report.id}`}
              className="w-full py-2.5 rounded-xl bg-[#1D63ED] hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
            >
              Review Report #{report.id} Now
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
