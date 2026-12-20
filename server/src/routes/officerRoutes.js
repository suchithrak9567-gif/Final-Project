import { Router } from 'express';
import { updateAssignedReportStatus } from '../controllers/officerController.js';
import { authorize, protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { officerUpdateSchema } from '../validators/reportValidators.js';

const router = Router();

router.use(protect, authorize(ROLES.OFFICER));

router.patch('/reports/:code/status', validate(officerUpdateSchema), updateAssignedReportStatus);

export default router;
