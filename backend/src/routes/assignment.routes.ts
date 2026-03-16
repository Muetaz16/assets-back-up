import { Router } from 'express';
import * as assignmentController from '../controllers/assignment.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', assignmentController.getAssignments);
router.post('/assign', assignmentController.assign);
router.post('/return/:id', assignmentController.returnAsset);
router.put('/:id', assignmentController.updateAssignment);
router.delete('/:id', assignmentController.deleteAssignment);

export default router;
