import fs from 'fs';
import path from 'path';
import { UPLOADS_DIR } from '../middleware/upload.js';
import { AuditLog } from '../models/AuditLog.js';
import { REPORT_STATUSES, Report } from '../models/Report.js';
import { ROLES, User } from '../models/User.js';
import { runAiTriageWithFallback } from '../services/aiTriageService.js';
import {
  createNotification,
  generateNextReportCode,
  recordAuditLog,
  serializeReport,
} from '../services/reportService.js';

function canAccessReport(user, report) {
  if (user.role === ROLES.ADMIN) return true;
  if (user.role === ROLES.CITIZEN) {
    return report.reporterId.toString() === user._id.toString();
  }
  if (user.role === ROLES.OFFICER) {
    const isAssignedToDept =
      user.departmentId && report.assignedDepartmentId === user.departmentId;
    const isSuggestedForDept =
      user.departmentId &&
      [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(report.status) &&
      report.aiRecommendation?.suggestedDepartmentId === user.departmentId;
    return (
      report.assignedOfficerId?.toString() === user._id.toString() ||
      isAssignedToDept ||
      isSuggestedForDept
    );
  }
  return false;
}

export async function listReports(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};

    if (req.user.role === ROLES.CITIZEN) {
      filter.reporterId = req.user._id;
    } else if (req.user.role === ROLES.OFFICER) {
      filter.$or = [
        { assignedOfficerId: req.user._id },
        ...(req.user.departmentId
          ? [
              { assignedDepartmentId: req.user.departmentId },
              {
                status: { $in: [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW] },
                'aiRecommendation.suggestedDepartmentId': req.user.departmentId,
              },
            ]
          : []),
      ];
    }

    if (req.query.status && req.query.status !== 'ALL') {
      filter.status = req.query.status;
    }

    const [docs, total] = await Promise.all([
      Report.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Report.countDocuments(filter),
    ]);

    res.json({
      reports: docs.map(serializeReport),
      pagination: { page, limit, total },
    });
  } catch (err) {
    next(err);
  }
}

export async function getReportByCode(req, res, next) {
  try {
    const report = await Report.findOne({ reportCode: req.params.code });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }
    if (!canAccessReport(req.user, report)) {
      return res.status(403).json({ message: 'Forbidden: access denied for this report.' });
    }
    res.json({ report: serializeReport(report) });
  } catch (err) {
    next(err);
  }
}

export async function getReportMedia(req, res, next) {
  try {
    const report = await Report.findOne({ reportCode: req.params.code });
    if (!report || !report.media?.filename) {
      return res.status(404).json({ message: 'Attachment not found.' });
    }
    if (!canAccessReport(req.user, report)) {
      return res.status(403).json({ message: 'Forbidden: cannot access this attachment.' });
    }

    const filePath = path.join(UPLOADS_DIR, path.basename(report.media.filename));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Attachment file missing from storage.' });
    }

    res.setHeader('Content-Type', report.media.mimeType || 'image/jpeg');
    res.sendFile(filePath);
  } catch (err) {
    next(err);
  }
}

export async function createReport(req, res, next) {
  try {
    const body = req.validatedBody;
    const reportCode = await generateNextReportCode();

    const activeReports = await Report.find({
      status: { $nin: [REPORT_STATUSES.REJECTED, REPORT_STATUSES.RESOLVED] },
    })
      .select('reportCode title category area status')
      .limit(100)
      .lean();

    const aiRec = await runAiTriageWithFallback(body, activeReports);
    const now = new Date();

    const report = await Report.create({
      reportCode,
      reporterId: req.user._id,
      reporterName: req.user.name,
      title: body.title,
      description: body.description,
      category: body.category,
      severity: body.severity,
      area: body.area,
      address: body.address,
      coordinates: {
        lat: body.lat ?? 12.9716,
        lng: body.lng ?? 77.5946,
      },
      mapPin: {
        x: body.pinX ?? 48,
        y: body.pinY ?? 46,
      },
      media: req.savedMedia || undefined,
      status: REPORT_STATUSES.UNDER_REVIEW,
      priority: aiRec.suggestedPriority,
      aiRecommendation: aiRec,
      statusHistory: [
        {
          previousStatus: null,
          newStatus: REPORT_STATUSES.SUBMITTED,
          title: 'Issue Reported',
          note: 'Citizen submitted report with location and supporting details.',
          updatedBy: req.user.name,
          role: ROLES.CITIZEN,
          createdAt: now,
        },
        {
          previousStatus: REPORT_STATUSES.SUBMITTED,
          newStatus: REPORT_STATUSES.UNDER_REVIEW,
          title: 'AI Analysis Complete',
          note: `AI suggested ${aiRec.suggestedPriority} priority (${aiRec.mode}). Awaiting mandatory human supervisor review.`,
          updatedBy: 'CivicSense Triage',
          role: 'system',
          createdAt: now,
        },
      ],
    });

    await recordAuditLog({
      reportId: reportCode,
      reportTitle: report.title,
      reporterId: req.user._id,
      departmentId: aiRec.suggestedDepartmentId,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: ROLES.CITIZEN,
      action: 'REPORT_SUBMITTED',
      details: `Submitted ${report.title} in ${report.area}.`,
    });

    await createNotification({
      userId: req.user._id,
      reportId: reportCode,
      title: `Report #${reportCode} submitted`,
      description: `AI triage complete for "${report.title}". Pending supervisor review.`,
      type: 'info',
    });

    res.status(201).json({ report: serializeReport(report) });
  } catch (err) {
    next(err);
  }
}

export async function updateReportDetails(req, res, next) {
  try {
    const report = await Report.findOne({ reportCode: req.params.code });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const isOwner = report.reporterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: you cannot edit this report.' });
    }

    if (!isAdmin) {
      const canCitizenEdit = [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(
        report.status
      );
      if (!canCitizenEdit) {
        return res.status(400).json({
          message: 'Citizens can only edit reports before official supervisor assignment.',
        });
      }
    }

    const updates = req.validatedBody;
    const changedFields = [];
    const allowedFields = isAdmin
      ? [
          'title',
          'description',
          'category',
          'severity',
          'area',
          'address',
          'coordinates',
          'priority',
          'assignedDepartmentId',
        ]
      : ['title', 'description', 'category', 'severity', 'area', 'address', 'coordinates'];

    allowedFields.forEach((field) => {
      if (updates[field] !== undefined && updates[field] !== report[field]) {
        report[field] = updates[field];
        changedFields.push(field);
      }
    });

    if (isAdmin && updates.assignedOfficerId) {
      const officer = await User.findById(updates.assignedOfficerId);
      if (!officer || officer.role !== ROLES.OFFICER) {
        return res.status(400).json({ message: 'Invalid officer selected for assignment.' });
      }
      report.assignedOfficerId = officer._id;
      report.assignedOfficerName = officer.name;
      if (!report.assignedDepartmentId && officer.departmentId) {
        report.assignedDepartmentId = officer.departmentId;
      }
      changedFields.push('assignedOfficer');
    }

    if ([REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(report.status)) {
      const others = await Report.find({
        reportCode: { $ne: report.reportCode },
        status: { $nin: [REPORT_STATUSES.REJECTED, REPORT_STATUSES.RESOLVED] },
      })
        .select('reportCode title category area status')
        .limit(50)
        .lean();
      report.aiRecommendation = await runAiTriageWithFallback(report, others);
      if (!isAdmin || !updates.priority) {
        report.priority = report.aiRecommendation.suggestedPriority;
      }
    }

    report.isEdited = true;
    report.lastAction = 'Edited';

    const editSummary =
      updates.editSummary ||
      (changedFields.length > 0
        ? `Updated fields: ${changedFields.join(', ')}.`
        : 'Report details updated.');

    report.statusHistory.push({
      previousStatus: report.status,
      newStatus: report.status,
      title: 'Report Edited',
      note: editSummary,
      updatedBy: req.user.name,
      role: req.user.role,
      createdAt: new Date(),
    });

    await report.save();

    await recordAuditLog({
      reportId: report.reportCode,
      reportTitle: report.title,
      reporterId: report.reporterId,
      departmentId: report.assignedDepartmentId || report.aiRecommendation?.suggestedDepartmentId,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'REPORT_EDITED',
      details: editSummary,
    });

    await createNotification({
      userId: report.reporterId,
      reportId: report.reportCode,
      title: `Report #${report.reportCode} edited`,
      description: editSummary,
      type: 'info',
    });

    res.json({ report: serializeReport(report) });
  } catch (err) {
    next(err);
  }
}

export async function deleteReportByCode(req, res, next) {
  try {
    const report = await Report.findOne({ reportCode: req.params.code });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const isOwner = report.reporterId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === ROLES.ADMIN;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({ message: 'Forbidden: you cannot delete this report.' });
    }

    if (!isAdmin) {
      const canCitizenDelete = [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(
        report.status
      );
      if (!canCitizenDelete) {
        return res.status(400).json({
          message: 'Citizens can only delete reports that are not yet assigned.',
        });
      }
    }

    const reason = (req.body?.reason || '').trim();
    const reportCode = report.reportCode;
    const reportTitle = report.title;
    const reportArea = report.area;
    const reporterId = report.reporterId;
    const deptId = report.assignedDepartmentId || report.aiRecommendation?.suggestedDepartmentId;

    if (report.media?.filename) {
      const filePath = path.join(UPLOADS_DIR, path.basename(report.media.filename));
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    await Report.deleteOne({ _id: report._id });

    const details = reason
      ? `Deleted "${reportTitle}" (${reportArea}): ${reason}`
      : `Deleted "${reportTitle}" (${reportArea}).`;

    await recordAuditLog({
      reportId: reportCode,
      reportTitle,
      reporterId,
      departmentId: deptId,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: req.user.role,
      action: 'REPORT_DELETED',
      details,
    });

    await createNotification({
      userId: reporterId,
      reportId: reportCode,
      title: `Report #${reportCode} deleted`,
      description: details,
      type: 'warning',
    });

    res.json({ message: `Report #${reportCode} deleted.`, deletedReportId: reportCode });
  } catch (err) {
    next(err);
  }
}

export async function listMyAuditActivity(req, res, next) {
  try {
    const filter = {};
    if (req.user.role === ROLES.CITIZEN) {
      filter.reporterId = req.user._id;
    } else if (req.user.role === ROLES.OFFICER) {
      if (req.user.departmentId) {
        filter.departmentId = req.user.departmentId;
      } else {
        filter.actorId = req.user._id;
      }
    }

    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(50).lean();
    res.json({
      auditLogs: logs.map((l) => ({
        id: l._id.toString(),
        reportId: l.reportId,
        reportTitle: l.reportTitle,
        reporterId: l.reporterId?.toString() || null,
        departmentId: l.departmentId || null,
        actorName: l.actorName,
        actorRole: l.actorRole,
        action: l.action,
        details: l.details,
        createdAt: l.createdAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}
