import { Router } from 'express';
import * as assetController from '../controllers/asset.controller.js';
import { authenticateToken, authorizePermission } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/public/:id', assetController.getAssetPublic);

router.use(authenticateToken);

router.get('/', assetController.getAssets);
router.get('/:id/qr', assetController.getQRCode);
router.post('/bulk', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssets'), assetController.bulkCreateAssets);
router.post('/', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssets'), assetController.createAsset);
router.put('/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssets'), assetController.updateAsset);
router.delete('/:id', authorizePermission(['ADMIN', 'ASSET_MANAGER'], 'canEditAssets'), assetController.deleteAsset);

export default router;
