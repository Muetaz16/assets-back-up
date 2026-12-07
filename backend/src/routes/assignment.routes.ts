import { Router } from 'express';
import * as assignmentController from '../controllers/assignment.controller.js';
import { authenticateToken, authorizeRole, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', assignmentController.getAssignments);
router.post('/assign', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssignments'), assignmentController.assign);
router.post('/return/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssignments'), assignmentController.returnAsset);
router.put('/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssignments'), assignmentController.updateAssignment);
router.delete('/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssignments'), assignmentController.deleteAssignment);

export default router;
