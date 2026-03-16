import { Router } from 'express';
import * as assetController from '../controllers/asset.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/public/:id', assetController.getAssetPublic);

router.use(authenticateToken);

router.get('/', assetController.getAssets);
router.post('/', assetController.createAsset);
router.put('/:id', assetController.updateAsset);
router.delete('/:id', assetController.deleteAsset);

export default router;
