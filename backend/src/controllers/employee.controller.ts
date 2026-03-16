import { Request, Response } from 'express';
import * as employeeService from '../services/employee.service.js';
import { z } from 'zod';
import prisma from '../utils/prisma.js';

const employeeSchema = z.object({
    fullName: z.string().min(1),
    department: z.string().min(1),
    country: z.string().min(1),
    employeeCode: z.string().min(1),
});

export const getEmployees = async (req: Request, res: Response) => {
    try {
        const filters = {
            search: req.query.search as string,
            skip: req.query.skip,
            take: req.query.take,
        };
        const result = await employeeService.getAllEmployees(filters);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching employees' });
    }
};

export const getEmployeeDetail = async (req: Request, res: Response) => {
    try {
        const employee = await employeeService.getEmployeeWithAssets(req.params.id);
        if (!employee) return res.status(404).json({ message: 'Employee not found' });
        res.json(employee);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching employee details' });
    }
};

export const createEmployee = async (req: Request, res: Response) => {
    try {
        const data = employeeSchema.parse(req.body);
        const employee = await prisma.employee.create({ data });
        res.status(201).json(employee);
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ errors: error.errors });
        }
        
        // Handle Prisma Unique Constraint error
        if (error.code === 'P2002') {
            return res.status(400).json({ message: 'Employee Code already exists. Please use a unique code.' });
        }

        console.error('Create Employee Error:', error);
        res.status(400).json({ message: 'Error creating employee' });
    }
};

export const deleteEmployee = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await employeeService.deleteEmployee(id);
        res.status(204).send();
    } catch (error: any) {
        res.status(500).json({ message: error.message || 'Error deleting employee' });
    }
};

