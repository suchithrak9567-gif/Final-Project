import bcrypt from 'bcryptjs';
import { AuditLog } from '../models/AuditLog.js';
import { Department } from '../models/Department.js';
import { ALLOWED_STATUS_TRANSITIONS, REPORT_STATUSES, Report } from '../models/Report.js';
import { ROLES, User } from '../models/User.js';
import {
  createNotification,
  recordAuditLog,
  serializeReport,
} from '../services/reportService.js';

export async function getAdminSummary(req, res, next) {
  try {
    const [total, inProgress, resolved, pendingReview, rejected, byCategoryRaw, departments] =
      await Promise.all([
        Report.countDocuments(),
        Report.countDocuments({
          status: { $in: [REPORT_STATUSES.ASSIGNED, REPORT_STATUSES.IN_PROGRESS] },
        }),
        Report.countDocuments({ status: REPORT_STATUSES.RESOLVED }),
        Report.countDocuments({
          status: { $in: [REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW] },
        }),
        Report.countDocuments({ status: REPORT_STATUSES.REJECTED }),
        Report.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
        Department.find({ active: true }).lean(),
      ]);

    const byPriorityRaw = await Report.aggregate([
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]);

    res.json({
      counts: { total, inProgress, resolved, pendingReview, rejected },
      byCategory: byCategoryRaw.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      byPriority: byPriorityRaw.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      departments,
    });
  } catch (err) {
    next(err);
  }
}

export async function reviewReportDecision(req, res, next) {
  try {
    const { decision, finalCategory, finalPriority, assignedDepartmentId, assignedOfficerId, note } =
      req.validatedBody;

    const report = await Report.findOne({ reportCode: req.params.code });
    if (!report) {
      return res.status(404).json({ message: 'Report not found.' });
    }

    const previousStatus = report.status;
    if (![REPORT_STATUSES.SUBMITTED, REPORT_STATUSES.UNDER_REVIEW].includes(previousStatus)) {
      return res.status(400).json({
        message: `Report is already "${previousStatus}" and cannot be reviewed again.`,
      });
    }

    const now = new Date();

    if (decision === 'Rejected') {
      if (!ALLOWED_STATUS_TRANSITIONS[previousStatus]?.includes(REPORT_STATUSES.REJECTED)) {
        return res.status(400).json({ message: 'Invalid status transition to Rejected.' });
      }
      if (!note || !note.trim()) {
        return res.status(400).json({ message: 'A rejection reason note is required.' });
      }

      report.status = REPORT_STATUSES.REJECTED;
      report.lastAction = 'Updated';
      report.reviewDecision = {
        decision: 'Rejected',
        reviewedBy: req.user.name,
        reviewedAt: now,
        note: note.trim(),
        editedFields: [],
      };
      report.statusHistory.push({
        previousStatus,
        newStatus: REPORT_STATUSES.REJECTED,
        title: 'Report Rejected',
        note: note.trim(),
        updatedBy: req.user.name,
        role: ROLES.ADMIN,
        createdAt: now,
      });

      await report.save();

      await recordAuditLog({
        reportId: report.reportCode,
        reportTitle: report.title,
        reporterId: report.reporterId,
        departmentId: report.aiRecommendation?.suggestedDepartmentId,
        actorId: req.user._id,
        actorName: req.user.name,
        actorRole: ROLES.ADMIN,
        action: 'REVIEW_REJECTED',
        details: note.trim(),
      });

      await createNotification({
        userId: report.reporterId,
        reportId: report.reportCode,
        title: `Report #${report.reportCode} rejected during review`,
        description: note.trim(),
        type: 'warning',
      });

      return res.json({ report: serializeReport(report) });
    }

    // Approve (or Edit & Approve) and Assign to Department + Officer
    if (!ALLOWED_STATUS_TRANSITIONS[previousStatus]?.includes(REPORT_STATUSES.ASSIGNED)) {
      return res.status(400).json({ message: 'Invalid status transition to Assigned.' });
    }

    const targetDeptId =
      assignedDepartmentId ||
      report.aiRecommendation?.suggestedDepartmentId ||
      'dept_pwd';

    let officer = null;
    if (assignedOfficerId) {
      officer = await User.findById(assignedOfficerId);
    }
    if (!officer) {
      officer = await User.findOne({ role: ROLES.OFFICER, departmentId: targetDeptId });
    }
    if (!officer || officer.role !== ROLES.OFFICER) {
      return res.status(400).json({
        message: 'A valid Department Officer is required before assigning this report.',
      });
    }

    const editedFields = [];
    if (finalCategory && finalCategory !== report.aiRecommendation?.suggestedCategory) {
      editedFields.push('category');
    }
    if (finalPriority && finalPriority !== report.aiRecommendation?.suggestedPriority) {
      editedFields.push('priority');
    }
    if (targetDeptId !== report.aiRecommendation?.suggestedDepartmentId) {
      editedFields.push('department');
    }

    report.category = finalCategory || report.category;
    report.priority = finalPriority || report.priority;
    report.assignedDepartmentId = targetDeptId;
    report.assignedOfficerId = officer._id;
    report.assignedOfficerName = officer.name;
    report.status = REPORT_STATUSES.ASSIGNED;
    report.lastAction = editedFields.length > 0 ? 'Edited' : 'Updated';
    if (editedFields.length > 0) report.isEdited = true;

    const decisionLabel = editedFields.length > 0 ? 'Edited & Approved' : 'Approved';
    const decisionNote =
      note?.trim() || `Supervisor ${decisionLabel.toLowerCase()} and assigned to ${officer.name}.`;

    report.reviewDecision = {
      decision: decisionLabel,
      reviewedBy: req.user.name,
      reviewedAt: now,
      note: decisionNote,
      editedFields,
    };

    report.statusHistory.push({
      previousStatus,
      newStatus: REPORT_STATUSES.ASSIGNED,
      title: `Assigned to ${officer.name}`,
      note: decisionNote,
      updatedBy: req.user.name,
      role: ROLES.ADMIN,
      createdAt: now,
    });

    await report.save();

    await recordAuditLog({
      reportId: report.reportCode,
      reportTitle: report.title,
      reporterId: report.reporterId,
      departmentId: targetDeptId,
      actorId: req.user._id,
      actorName: req.user.name,
      actorRole: ROLES.ADMIN,
      action:
        editedFields.length > 0 ? 'REVIEW_EDITED_AND_ASSIGNED' : 'REVIEW_APPROVED_AND_ASSIGNED',
      details: `${decisionLabel} -> Assigned to ${officer.name} (${targetDeptId}).`,
    });

    await Promise.all([
      createNotification({
        userId: report.reporterId,
        reportId: report.reportCode,
        title: `Report #${report.reportCode} approved & assigned`,
        description: `Assigned to ${officer.name}.`,
        type: 'info',
      }),
      createNotification({
        userId: officer._id,
        reportId: report.reportCode,
        title: `New assignment: #${report.reportCode}`,
        description: `${report.title} (${report.area}) assigned to you.`,
        type: 'info',
      }),
    ]);

    res.json({ report: serializeReport(report) });
  } catch (err) {
    next(err);
  }
}

export async function listUsersAndDepartments(req, res, next) {
  try {
    const [users, departments] = await Promise.all([
      User.find().sort({ createdAt: -1 }),
      Department.find().sort({ code: 1 }).lean(),
    ]);

    res.json({
      users: users.map((u) => u.toSafeJSON()),
      departments,
    });
  } catch (err) {
    next(err);
  }
}

export async function createOfficerAccount(req, res, next) {
  try {
    const { name, email, password, departmentId, area } = req.validatedBody;
    const normalizedEmail = email.toLowerCase();
    const exists = await User.findOne({ email: normalizedEmail });
    if (exists) {
      return res.status(409).json({ message: 'A user with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');

    const officer = await User.create({
      name,
      email: normalizedEmail,
      passwordHash,
      role: ROLES.OFFICER,
      departmentId,
      area: area || 'City Zone',
      avatarInitials: initials || 'OF',
    });

    res.status(201).json({ user: officer.toSafeJSON() });
  } catch (err) {
    next(err);
  }
}

export async function listAllAuditLogs(req, res, next) {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100).lean();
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
