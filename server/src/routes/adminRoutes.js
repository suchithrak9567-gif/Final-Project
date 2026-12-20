import { Router } from 'express';
import {
  createOfficerAccount,
  getAdminSummary,
  listAllAuditLogs,
  listUsersAndDepartments,
  reviewReportDecision,
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { createOfficerSchema } from '../validators/authValidators.js';
import { reviewDecisionSchema } from '../validators/reportValidators.js';

const router = Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get('/summary', getAdminSummary);
router.get('/users', listUsersAndDepartments);
router.post('/officers', validate(createOfficerSchema), createOfficerAccount);
router.get('/audit-logs', listAllAuditLogs);
router.post('/reports/:code/review', validate(reviewDecisionSchema), reviewReportDecision);

export default router;
