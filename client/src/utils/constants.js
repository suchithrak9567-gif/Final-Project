export const ROLES = {
  CITIZEN: 'citizen',
  OFFICER: 'officer',
  ADMIN: 'admin',
};

// Fixed MVP issue categories as defined in Requirement Analysis & MVP notes
export const ISSUE_CATEGORIES = [
  {
    id: 'road_damage',
    label: 'Road Damage',
    shortLabel: 'Road Damage',
    description: 'Potholes, cracks, broken pavement, sunken manholes',
    defaultDepartment: 'dept_pwd',
    color: '#2563EB',
    bgClass: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  {
    id: 'garbage',
    label: 'Garbage',
    shortLabel: 'Garbage',
    description: 'Overflowing bins, illegal dumping, uncollected waste',
    defaultDepartment: 'dept_municipal',
    color: '#16A34A',
    bgClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    id: 'water_leakage',
    label: 'Water Leakage',
    shortLabel: 'Water Leakage',
    description: 'Burst pipes, waterlogging, leaking valves, drainage block',
    defaultDepartment: 'dept_water',
    color: '#0EA5E9',
    bgClass: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    id: 'streetlight',
    label: 'Streetlight',
    shortLabel: 'Streetlight',
    description: 'Non-working street lamps, flickering lights, damaged poles',
    defaultDepartment: 'dept_electricity',
    color: '#F59E0B',
    bgClass: 'bg-amber-50 text-amber-700 border-amber-200',
  },
];

export const SEVERITY_LEVELS = [
  { id: 'low', label: 'Low', description: 'Minor inconvenience, non-urgent' },
  { id: 'medium', label: 'Medium', description: 'Disrupts daily activity, needs attention' },
  { id: 'high', label: 'High', description: 'Safety hazard or major service disruption' },
];

export const PRIORITIES = ['Low', 'Medium', 'High'];

// Enforced MVP status workflow
export const REPORT_STATUSES = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  RESOLVED: 'Resolved',
  REJECTED: 'Rejected',
};

// Permitted status transitions enforced on client & server
export const ALLOWED_STATUS_TRANSITIONS = {
  [REPORT_STATUSES.SUBMITTED]: [REPORT_STATUSES.UNDER_REVIEW, REPORT_STATUSES.REJECTED],
  [REPORT_STATUSES.UNDER_REVIEW]: [REPORT_STATUSES.ASSIGNED, REPORT_STATUSES.REJECTED],
  [REPORT_STATUSES.ASSIGNED]: [REPORT_STATUSES.IN_PROGRESS, REPORT_STATUSES.RESOLVED],
  [REPORT_STATUSES.IN_PROGRESS]: [REPORT_STATUSES.RESOLVED],
  [REPORT_STATUSES.RESOLVED]: [],
  [REPORT_STATUSES.REJECTED]: [],
};

export const DEPARTMENTS = [
  {
    id: 'dept_pwd',
    name: 'Public Works & Roads (PWD)',
    shortName: 'PWD',
    supportedCategories: ['road_damage'],
    active: true,
    performance: 95,
  },
  {
    id: 'dept_municipal',
    name: 'Municipal Sanitation',
    shortName: 'Municipal',
    supportedCategories: ['garbage'],
    active: true,
    performance: 85,
  },
  {
    id: 'dept_electricity',
    name: 'Electricity & Streetlights',
    shortName: 'Electricity',
    supportedCategories: ['streetlight'],
    active: true,
    performance: 68,
  },
  {
    id: 'dept_water',
    name: 'Water Supply & Drainage',
    shortName: 'Water',
    supportedCategories: ['water_leakage'],
    active: true,
    performance: 90,
  },
];

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function getHomePathForRole(role) {
  if (role === ROLES.ADMIN) return '/admin/dashboard';
  if (role === ROLES.OFFICER) return '/officer/dashboard';
  return '/dashboard';
}

export function getCategoryMeta(categoryId) {
  switch (categoryId) {
    case 'road_damage':
      return {
        label: 'Road Damage',
        iconBg: 'bg-blue-50 text-blue-600',
        pill: 'bg-blue-50 text-blue-700 border-blue-200',
      };
    case 'garbage':
      return {
        label: 'Garbage',
        iconBg: 'bg-emerald-50 text-emerald-600',
        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 'water_leakage':
      return {
        label: 'Water Leakage',
        iconBg: 'bg-sky-50 text-sky-600',
        pill: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    case 'streetlight':
      return {
        label: 'Streetlight',
        iconBg: 'bg-amber-50 text-amber-600',
        pill: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    default:
      return {
        label: 'Civic Issue',
        iconBg: 'bg-slate-100 text-slate-600',
        pill: 'bg-slate-100 text-slate-700 border-slate-200',
      };
  }
}
