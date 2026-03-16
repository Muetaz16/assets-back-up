import { Router } from 'express';
import * as dashboardController from '../controllers/dashboard.controller.js';
import * as categoryController from '../controllers/category.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/stats', dashboardController.getStats);
router.get('/categories', categoryController.getCategories);
router.post('/categories', categoryController.createCategory);

export default router;
