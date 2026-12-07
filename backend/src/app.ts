import express, { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import authRoutes from './routes/auth.routes.js';
import assetRoutes from './routes/asset.routes.js';
import employeeRoutes from './routes/employee.routes.js';
import assignmentRoutes from './routes/assignment.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import reportRoutes from './routes/reports.routes.js';
import requestRoutes from './routes/request.routes.js';
import orgRoutes from './routes/org.routes.js';
import documentRoutes from './routes/document.routes.js';
import inventoryRoutes from './routes/inventory.routes.js';
import vehicleRoutes from './routes/vehicle.routes.js';
import path from 'path';

dotenv.config();

const app: Application = express();

// Middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/api/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/org', orgRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/vehicles', vehicleRoutes);

// Health Check
app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'OK', message: 'IT Asset Tracking API is running' });
});

import { errorHandler } from './utils/errorHandler.js';

// Error Handling
app.use(errorHandler);

export default app;
