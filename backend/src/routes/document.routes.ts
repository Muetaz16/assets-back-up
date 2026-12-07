import { Router } from 'express';
import * as DocumentController from '../controllers/document.controller.js';
import { authenticateToken, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

// All document routes require authentication
router.use(authenticateToken);

// List and Create Documents (Admin, Archivist or with specific permissions)
router.get('/', authorizePermission(['ADMIN', 'ARCHIVIST'], 'canViewArchive'), DocumentController.listDocuments);
router.post('/', authorizePermission(['ADMIN', 'ARCHIVIST'], ['canManageArchive', 'canEditArchive']), DocumentController.createDocument);

// Document Types
router.get('/types', authorizePermission(['ADMIN', 'ARCHIVIST'], 'canViewArchive'), DocumentController.listDocumentTypes);

// Specific Document Actions
router.get('/:id', authorizePermission(['ADMIN', 'ARCHIVIST'], 'canViewArchive'), DocumentController.listDocuments); 
router.post('/:id/upload', authorizePermission(['ADMIN', 'ARCHIVIST'], ['canManageArchive', 'canEditArchive']), DocumentController.upload.single('file'), DocumentController.uploadFile);
router.post('/:id/revision', authorizePermission(['ADMIN', 'ARCHIVIST'], ['canManageArchive', 'canEditArchive']), DocumentController.createRevision);
router.delete('/:id', authorizePermission(['ADMIN', 'ARCHIVIST'], ['canManageArchive', 'canEditArchive']), DocumentController.deleteDocument);

export default router;
