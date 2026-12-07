import { Router } from 'express';
import * as orgController from '../controllers/org.controller.js';
import { authenticateToken, authorizeRole, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

// Read-only for all logged in users (for selectors)
router.get('/companies', orgController.getCompanies);
router.get('/groups', orgController.getGroups);
router.get('/departments', orgController.getDepartments);
router.get('/units', orgController.getUnits);
router.get('/offices', orgController.getOffices);
router.get('/categories', orgController.getCategories);

// Management for Admin only
router.post('/companies', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.createCompany);
router.delete('/companies/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.deleteCompany);
router.post('/groups', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.createGroup);
router.put('/groups/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.updateGroup);
router.delete('/groups/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.deleteGroup);

router.post('/departments', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.createDepartment);
router.put('/departments/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.updateDepartment);
router.delete('/departments/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.deleteDepartment);

router.post('/units', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.createUnit);
router.put('/units/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.updateUnit);
router.delete('/units/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.deleteUnit);

router.post('/offices', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.createOffice);
router.put('/offices/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.updateOffice);
router.delete('/offices/:id', authorizePermission(['ADMIN', 'SUPER_ADMIN'], 'canManageOrganization'), orgController.deleteOffice);

export default router;
