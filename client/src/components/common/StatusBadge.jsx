import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { REPORT_STATUSES } from '../../utils/constants';

const STATUS_STYLE_MAP = {
  [REPORT_STATUSES.SUBMITTED]: {
    classes: 'bg-slate-100 text-slate-700 border-slate-200',
    dot: 'bg-slate-500',
    Icon: FileText,
  },
  [REPORT_STATUSES.UNDER_REVIEW]: {
    classes: 'bg-amber-50 text-amber-700 border-amber-200',
    dot: 'bg-amber-500',
    Icon: Eye,
  },
  [REPORT_STATUSES.ASSIGNED]: {
    classes: 'bg-sky-50 text-sky-700 border-sky-200',
    dot: 'bg-sky-500',
    Icon: UserCheck,
  },
  [REPORT_STATUSES.IN_PROGRESS]: {
    classes: 'bg-orange-50 text-orange-700 border-orange-200',
    dot: 'bg-orange-500',
    Icon: Clock,
  },
  [REPORT_STATUSES.RESOLVED]: {
    classes: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    dot: 'bg-emerald-500',
    Icon: CheckCircle2,
  },
  [REPORT_STATUSES.REJECTED]: {
    classes: 'bg-rose-50 text-rose-700 border-rose-200',
    dot: 'bg-rose-500',
    Icon: XCircle,
  },
};

export function StatusBadge({ status, size = 'sm' }) {
  const cfg = STATUS_STYLE_MAP[status] || STATUS_STYLE_MAP[REPORT_STATUSES.SUBMITTED];
  const Icon = cfg.Icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap ${
        cfg.classes
      } ${size === 'xs' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'}`}
    >
      <Icon className={size === 'xs' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {status}
    </span>
  );
}
