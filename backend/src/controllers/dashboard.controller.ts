import { Request, Response } from 'express';
import { DashboardService } from '../services/dashboard.service.js';
import { catchAsync } from '../utils/errorHandler.js';

export const getStats = catchAsync(async (req: Request, res: Response) => {
    const stats = await DashboardService.getDashboardStats();
    res.json(stats);
});
