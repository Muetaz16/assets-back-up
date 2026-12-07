import { Router } from 'express';
import * as requestController from '../controllers/request.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', requestController.getRequests);
router.post('/', requestController.createRequest);
router.get('/:id', requestController.getRequest);
router.put('/:id', requestController.updateRequest);
router.delete('/:id', requestController.deleteRequest);
router.put('/:id/approve', requestController.approveRequest);
router.put('/:id/reject', requestController.rejectRequest);
router.get('/:id/word', requestController.exportWord);
router.get('/:id/buying-list', requestController.exportBuyingList);

export default router;
