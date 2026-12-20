import { Router } from 'express';
import {
  createReport,
  deleteReportByCode,
  getReportByCode,
  getReportMedia,
  listMyAuditActivity,
  listReports,
  updateReportDetails,
} from '../controllers/reportController.js';
import { authorize, protect } from '../middleware/auth.js';
import { uploadSingleImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { createReportSchema, editReportSchema } from '../validators/reportValidators.js';

const router = Router();

router.use(protect);

router.get('/', listReports);
router.get('/activity/me', listMyAuditActivity);
router.post(
  '/',
  authorize(ROLES.CITIZEN),
  uploadSingleImage,
  validate(createReportSchema),
  createReport
);
router.get('/:code', getReportByCode);
router.get('/:code/media', getReportMedia);
router.patch('/:code', validate(editReportSchema), updateReportDetails);
router.delete('/:code', deleteReportByCode);

export default router;
