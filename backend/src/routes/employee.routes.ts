import { Router } from 'express';
import * as employeeController from '../controllers/employee.controller.js';
import { authenticateToken, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/', employeeController.getEmployees);
router.post('/', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditEmployees'), employeeController.createEmployee);
router.get('/:id', employeeController.getEmployeeDetail);
router.put('/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditEmployees'), employeeController.updateEmployee);
router.delete('/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditEmployees'), employeeController.deleteEmployee);


export default router;
