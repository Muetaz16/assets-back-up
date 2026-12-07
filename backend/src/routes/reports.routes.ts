import { Router } from 'express';
import * as reportsController from '../controllers/reports.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/export', reportsController.exportAssignments);
router.get('/assets/export', reportsController.exportAssets);
router.get('/departments', reportsController.getDepartmentSummary);

export default router;

