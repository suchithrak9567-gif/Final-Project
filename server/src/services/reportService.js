import { AuditLog } from '../models/AuditLog.js';
import { Notification } from '../models/Notification.js';
import { Report } from '../models/Report.js';

export function serializeReport(doc) {
  const obj = doc.toObject ? doc.toObject() : doc;
  return {
    id: obj.reportCode,
    mongoId: obj._id?.toString(),
    reporterId: obj.reporterId?.toString(),
    reporterName: obj.reporterName,
    title: obj.title,
    description: obj.description,
    category: obj.category,
    severity: obj.severity,
    area: obj.area,
    address: obj.address,
    coordinates: obj.coordinates,
    mapPin: obj.mapPin,
    mediaUrl: obj.media?.filename ? `/api/reports/${obj.reportCode}/media` : null,
    status: obj.status,
    priority: obj.priority,
    aiRecommendation: obj.aiRecommendation || null,
    reviewDecision: obj.reviewDecision || null,
    assignedDepartmentId: obj.assignedDepartmentId || null,
    assignedOfficerId: obj.assignedOfficerId?.toString() || null,
    assignedOfficerName: obj.assignedOfficerName || null,
    isEdited: Boolean(obj.isEdited),
    lastAction: obj.lastAction || 'Submitted',
    statusHistory: obj.statusHistory || [],
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
}

export async function generateNextReportCode() {
  const latest = await Report.findOne().sort({ createdAt: -1, reportCode: -1 }).lean();
  if (!latest?.reportCode) return 'CS2025001';
  const num = Number(String(latest.reportCode).replace(/\D/g, '')) || 2025000;
  return `CS${num + 1}`;
}

export async function recordAuditLog({
  reportId,
  reportTitle = '',
  reporterId = null,
  departmentId = null,
  actorId = null,
  actorName,
  actorRole,
  action,
  details,
}) {
  return AuditLog.create({
    reportId,
    reportTitle,
    reporterId,
    departmentId,
    actorId,
    actorName,
    actorRole,
    action,
    details,
  });
}

export async function createNotification({ userId, reportId = null, title, description = '', type = 'info' }) {
  if (!userId) return null;
  return Notification.create({
    userId,
    reportId,
    title,
    description,
    type,
  });
}
