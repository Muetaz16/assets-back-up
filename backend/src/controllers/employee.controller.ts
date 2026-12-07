import { Request, Response } from 'express';
import { EmployeeService } from '../services/employee.service.js';
import { employeeSchema } from '../schemas/employee.schema.js';
import { catchAsync, AppError } from '../utils/errorHandler.js';

export const getEmployees = catchAsync(async (req: Request, res: Response) => {
    const filters = {
        search: req.query.search as string,
        skip: req.query.skip,
        take: req.query.take,
    };
    const result = await EmployeeService.getAllEmployees(filters);
    res.json(result);
});

export const getEmployeeDetail = catchAsync(async (req: Request, res: Response) => {
    const employee = await EmployeeService.getEmployeeWithAssets(req.params.id);
    if (!employee) throw new AppError('Employee not found', 404);
    res.json(employee);
});

export const createEmployee = catchAsync(async (req: Request, res: Response) => {
    const data = employeeSchema.parse(req.body);
    try {
        const employee = await EmployeeService.createEmployee(data);
        res.status(201).json(employee);
    } catch (error: any) {
        if (error.code === 'P2002') {
            throw new AppError('Employee Code already exists. Please use a unique code.', 400);
        }
        throw error;
    }
});

export const deleteEmployee = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    await EmployeeService.deleteEmployee(id);
    res.status(204).send();
});

export const updateEmployee = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const data = employeeSchema.parse(req.body);
    try {
        const employee = await EmployeeService.updateEmployee(id, data);
        res.json(employee);
    } catch (error: any) {
        if (error.code === 'P2002') {
            throw new AppError('Employee Code already exists. Please use a unique code.', 400);
        }
        throw error;
    }
});
