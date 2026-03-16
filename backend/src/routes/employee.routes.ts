import { Router } from 'express';
import * as employeeController from '../controllers/employee.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', employeeController.getEmployees);
router.post('/', employeeController.createEmployee);
router.get('/:id', employeeController.getEmployeeDetail);
router.delete('/:id', employeeController.deleteEmployee);


export default router;
