import { ALLOWED_STATUS_TRANSITIONS, REPORT_STATUSES, Report } from '../models/Report.js';
import { ROLES } from '../models/User.js';
import {
  createNotification,
  recordAuditLog,
  serializeReport,
} from '../services/reportService.js';

export async function updateAssignedReportStatus(req, res, next) {
  try {
    const { nextStatus, note } = req.validatedBody;
    const report = await Report.findOne({ reportCode: req.params.code });

    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const isAssignedOfficer =
      report.assignedOfficerId?.toString() === req.user._id.toString() ||
      (req.user.departmentId && report.assignedDepartmentId === req.user.departmentId);

    if (!isAssignedOfficer) {
      return res.status(403).json({
        message: 'Forbidden: you can only update reports assigned to you or your department.',
      });
    }

    // Cannot bypass human review gate
    if ([REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW, REPORT_STATUSES.REJECTED].includes(report.status)) {
      return res.status(400).json({
        message: 'Report must pass supervisor human review and assignment before officer updates.',
      });
    }

    const previousStatus = report.status;
    const now = new Date();

    // Progress note update without changing status
    if (!nextStatus || nextStatus === previousStatus) {
      if ([REPORT_STATUSES.RESOLVED, REPORT_STATUSES.REJECTED].includes(previousStatus)) {
        return res.status(400).json({ message: 'Cannot update a finalized report.' });
      }
      report.lastAction = 'Updated';
      report.statusHistory.push({
        previousStatus,
        newStatus: previousStatus,
        title: 'Officer Progress Update',
        note,
        updatedBy: req.user.name,
        role: ROLES.OFFICER,
        createdAt: now,
      });

      await report.save();

      await recordAuditLog({
        reportId: report.reportCode,
        reportTitle: report.title,
        reporterId: report.reporterId,
        departmentId: report.assignedDepartmentId,
        actorId: req.user._id,
        actorName: req.user.name,
        actorRole: ROLES.OFFICER,
        action: 'PROGRESS_UPDATED',
        details: note,
      });

      await createNotification({
        userId: report.reporterId,
        reportId: report.reportCode,
        title: `Progress update on #${report.reportCode}`,
        description: note,
        type: 'info',
      });

      return res.json({ report: serializeReport(report) });
    }

    const allowedNext = ALLOWED_STATUS_TRANSITIONS[previousStatus] || [];
    if (!allowedNext.includes(nextStatus)) {
      return res.status(400).json({
        message: `Invalid status transition: cannot move from "${previousStatus}" to "${nextStatus}".`,
      });
    }

    report.status = nextStatus;
    report.lastAction = 'Updated';
    report.statusHistory.push({
      previousStatus,
      newStatus: nextStatus,
      title: nextStatus,
      note,
      updatedBy: req.user.name,
      role: ROLES.OFFICER,
      createdAt: now,
    });

    await report.save();

    await recordAuditLog({
      reportId: report.reportCode,
      reportTitle: report.title,
      reporterId: report.reporterId,
      departmentId: report.assignedDepartmentId,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: ROLES.OFFICER,
      action: 'STATUS_UPDATED',
      details: `${previousStatus} -> ${nextStatus}: ${note}`,
    });

    await createNotification({
      userId: report.reporterId,
      reportId: report.reportCode,
      title: `Report #${report.reportCode} updated to ${nextStatus}`,
      description: note,
      type: nextStatus === REPORT_STATUSES.RESOLVED ? 'success' : 'info',
    });

    res.json({ report: serializeReport(report) });
  } catch (err) {
    next(err);
  }
}
