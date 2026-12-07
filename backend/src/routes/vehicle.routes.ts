import { Router } from 'express';
import { VehicleController } from '../controllers/vehicle.controller';
import { authenticateToken } from '../middleware/auth.middleware';

const router = Router();

router.use(authenticateToken);

router.get('/', VehicleController.getAll);
router.get('/export/all', VehicleController.exportAll);
router.get('/:id', VehicleController.getById);
router.put('/:id', VehicleController.update);
router.get('/:id/history', VehicleController.exportHistory);
router.post('/', VehicleController.create);
router.post('/:id/maintenance', VehicleController.logMaintenance);
router.delete('/:id', VehicleController.deleteVehicle);
router.get('/voucher/:logId', VehicleController.downloadVoucher);

export default router;
