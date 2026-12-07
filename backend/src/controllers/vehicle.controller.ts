import { Request, Response } from 'express';
import { VehicleService } from '../services/vehicle.service.js';
import { catchAsync, AppError } from '../utils/errorHandler.js';
import { vehicleSchema, maintenanceLogSchema } from '../schemas/vehicle.schema.js';

export class VehicleController {
    static getAll = catchAsync(async (req: Request, res: Response) => {
        const vehicles = await VehicleService.getAllVehicles();
        res.json(vehicles);
    });

    static getById = catchAsync(async (req: Request, res: Response) => {
        const vehicle = await VehicleService.getVehicleById(req.params.id);
        if (!vehicle) throw new AppError('Vehicle not found', 404);
        res.json(vehicle);
    });

    static create = catchAsync(async (req: Request, res: Response) => {
        const data = vehicleSchema.parse(req.body);
        const vehicle = await VehicleService.createVehicle(data);
        res.status(201).json(vehicle);
    });

    static update = catchAsync(async (req: Request, res: Response) => {
        const data = vehicleSchema.partial().parse(req.body);
        const vehicle = await VehicleService.updateVehicle(req.params.id, data);
        res.json(vehicle);
    });

    static logMaintenance = catchAsync(async (req: Request, res: Response) => {
        const data = maintenanceLogSchema.parse(req.body);
        const log = await VehicleService.logMaintenance(req.params.id, data);
        res.status(201).json(log);
    });

    static deleteVehicle = catchAsync(async (req: Request, res: Response) => {
        await VehicleService.deleteVehicle(req.params.id);
        res.status(204).send();
    });

    static downloadVoucher = catchAsync(async (req: Request, res: Response) => {
        const buffer = await VehicleService.generateMaintenanceVoucher(req.params.logId);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=MaintenanceVoucher.docx`);
        res.send(buffer);
    });

    static exportAll = catchAsync(async (req: Request, res: Response) => {
        const buffer = await VehicleService.generateAllVehiclesReport();
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=FleetReport.docx`);
        res.send(buffer);
    });

    static exportHistory = catchAsync(async (req: Request, res: Response) => {
        const buffer = await VehicleService.generateVehicleHistoryReport(req.params.id);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.setHeader('Content-Disposition', `attachment; filename=VehicleHistory.docx`);
        res.send(buffer);
    });
}
