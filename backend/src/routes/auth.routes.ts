import { Router } from 'express';
import { login, getMe, getUsers, createUser, updateUser, deleteUser } from '../controllers/auth.controller.js';
import { authenticateToken, authorizeRole, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/login', login);
router.get('/me', authenticateToken, getMe);

// Admin Routes
router.get('/users', authenticateToken, authorizePermission(['ADMIN'], 'canManageUsers'), getUsers);
router.post('/users', authenticateToken, authorizePermission(['ADMIN'], 'canManageUsers'), createUser);
router.put('/users/:id', authenticateToken, authorizePermission(['ADMIN'], 'canManageUsers'), updateUser);
router.delete('/users/:id', authenticateToken, authorizePermission(['ADMIN'], 'canManageUsers'), deleteUser);

export default router;
