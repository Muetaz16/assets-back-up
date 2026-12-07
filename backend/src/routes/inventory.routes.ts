import { Router } from 'express';
import * as inventoryController from '../controllers/inventory.controller.js';
import { StoreProductController } from '../controllers/store-product.controller.js';
import { authenticateToken, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

console.log('Registering inventory routes...');

router.use(authenticateToken);

// Middleware for store management
const canManageStore = authorizePermission(['ADMIN'], 'canManageStore');

// ORDER-based endpoints (فاتورة / invoice level)
router.get('/', inventoryController.getOrders);
router.get('/items', inventoryController.getFlatItems);
router.get('/export/word', inventoryController.exportWord);
router.get('/order/:id/voucher', inventoryController.exportVoucher);
router.post('/order/:id/dispatch-voucher', inventoryController.exportDispatchVoucher);
router.post('/dispatch-bulk', canManageStore, inventoryController.bulkDispatch);
router.get('/handover-requests', inventoryController.getHandoverRequests);
router.post('/handover-request/:id/fulfill', canManageStore, inventoryController.fulfillHandoverRequest);
router.get('/handover-history', inventoryController.getHandoverHistory);
router.get('/handover/:id/export', inventoryController.exportHandoverVoucher);
router.post('/', canManageStore, inventoryController.createOrder);
router.delete('/order/:id', canManageStore, inventoryController.deleteOrder);
router.delete('/handover/:id', canManageStore, inventoryController.deleteHandover);

// ITEM-level endpoints
router.delete('/item/:id', canManageStore, inventoryController.deleteItem);
router.post('/manual-move', canManageStore, inventoryController.manualMove);

// PRODUCT DEFINITIONS
router.get('/products', StoreProductController.getAll);
router.post('/products', canManageStore, StoreProductController.create);
router.put('/products/:id', canManageStore, StoreProductController.update);
router.delete('/products/:id', canManageStore, StoreProductController.delete);

export default router;
