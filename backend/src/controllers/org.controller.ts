import { Request, Response } from 'express';
import prisma from '../utils/prisma.js';

// Companies
// Companies - Legacy support
export const getCompanies = async (req: Request, res: Response) => {
    try {
        // Return groups as companies for legacy support
        const groups = await (prisma as any).group.findMany({
            orderBy: { name: 'asc' }
        });
        res.json(groups);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching companies' });
    }
};

export const createCompany = async (req: Request, res: Response) => {
    res.status(400).json({ message: 'Companies are now managed as Groups' });
};

export const deleteCompany = async (req: Request, res: Response) => {
    res.status(400).json({ message: 'Companies are now managed as Groups' });
};

// Groups
export const getGroups = async (req: Request, res: Response) => {
    try {
        const groups = await (prisma as any).group.findMany({
            include: {
                _count: { select: { departments: true, users: true } }
            }
        });
        res.json(groups);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching groups' });
    }
};

export const createGroup = async (req: Request, res: Response) => {
    try {
        const { name, shortCode } = req.body;
        const group = await (prisma as any).group.create({ data: { name, shortCode: shortCode?.trim().toUpperCase() } });
        res.status(201).json(group);
    } catch (error: any) {
        if (error.code === 'P2002') return res.status(400).json({ message: 'Group name already exists' });
        res.status(500).json({ message: 'Error creating group' });
    }
};

export const deleteGroup = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.group.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting group' });
    }
};

export const updateGroup = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, shortCode } = req.body;
        const group = await (prisma as any).group.update({
            where: { id },
            data: { name, shortCode: shortCode?.trim().toUpperCase() }
        });
        res.json(group);
    } catch (error) {
        res.status(500).json({ message: 'Error updating group' });
    }
};

// Departments
export const getDepartments = async (req: Request, res: Response) => {
    try {
        const { groupId } = req.query;
        const departments = await prisma.department.findMany({
            where: groupId ? { groupId: groupId as string } : {},
            include: { 
                group: { select: { name: true } },
                _count: { select: { units: true, users: true } } 
            }
        });
        res.json(departments);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching departments' });
    }
};

export const createDepartment = async (req: Request, res: Response) => {
    try {
        const { name, groupId, shortCode } = req.body;
        const dept = await prisma.department.create({ 
            data: { 
                name, 
                groupId,
                shortCode: shortCode?.trim().toUpperCase()
            } 
        });
        res.status(201).json(dept);
    } catch (error: any) {
        if (error.code === 'P2002') return res.status(400).json({ message: 'Department already exists in this group' });
        res.status(500).json({ message: 'Error creating department' });
    }
};

export const deleteDepartment = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.department.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting department' });
    }
};

export const updateDepartment = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, groupId, shortCode } = req.body;
        const dept = await prisma.department.update({
            where: { id },
            data: { 
                name, 
                groupId,
                shortCode: shortCode?.trim().toUpperCase()
            }
        });
        res.json(dept);
    } catch (error) {
        res.status(500).json({ message: 'Error updating department' });
    }
};

// Units
export const getUnits = async (req: Request, res: Response) => {
    try {
        const { departmentId } = req.query;
        const units = await prisma.unit.findMany({
            where: departmentId ? { departmentId: departmentId as string } : {},
            include: { 
                department: { select: { name: true, group: { select: { name: true } } } } 
            }
        });
        res.json(units);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching units' });
    }
};

export const createUnit = async (req: Request, res: Response) => {
    try {
        const { name, departmentId, shortCode } = req.body;
        const unit = await prisma.unit.create({ 
            data: { 
                name, 
                departmentId,
                shortCode: shortCode?.trim().toUpperCase()
            } 
        });
        res.status(201).json(unit);
    } catch (error: any) {
        if (error.code === 'P2002') return res.status(400).json({ message: 'Unit already exists in this department' });
        res.status(500).json({ message: 'Error creating unit' });
    }
};

export const deleteUnit = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await prisma.unit.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting unit' });
    }
};

export const updateUnit = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, departmentId, shortCode } = req.body;
        const unit = await prisma.unit.update({
            where: { id },
            data: { 
                name, 
                departmentId,
                shortCode: shortCode?.trim().toUpperCase()
            }
        });
        res.json(unit);
    } catch (error) {
        res.status(500).json({ message: 'Error updating unit' });
    }
};

// Offices
export const getOffices = async (req: Request, res: Response) => {
    try {
        const { groupId } = req.query;
        const offices = await (prisma as any).office.findMany({
            where: groupId ? { groupId: groupId as string } : {},
            include: { 
                group: { select: { name: true } },
                _count: { select: { employees: true, users: true } }
            }
        });
        res.json(offices);
    } catch (error) {
        console.error('getOffices error:', error);
        res.status(500).json({ message: 'Error fetching offices' });
    }
};

export const createOffice = async (req: Request, res: Response) => {
    try {
        const { name, groupId, shortCode } = req.body;
        const office = await (prisma as any).office.create({ 
            data: { 
                id: crypto.randomUUID(), // Manual ID if needed, but @id @default(uuid()) is better. Prisma schema shows @id for Office but no @default.
                name, 
                groupId,
                shortCode: shortCode?.trim().toUpperCase()
            } 
        });
        res.status(201).json(office);
    } catch (error: any) {
        if (error.code === 'P2002') return res.status(400).json({ message: 'Office already exists in this group' });
        res.status(500).json({ message: 'Error creating office' });
    }
};

export const updateOffice = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const { name, groupId, shortCode } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ message: 'Office name is required' });
        }

        const dataToUpdate: any = {
            name: name.trim()
        };

        if (groupId) {
            dataToUpdate.groupId = groupId;
        }

        if (shortCode !== undefined) {
            dataToUpdate.shortCode = shortCode && shortCode.trim() ? shortCode.trim().toUpperCase() : null;
        }

        const office = await (prisma as any).office.update({
            where: { id },
            data: dataToUpdate,
            include: { 
                group: { select: { name: true } },
                _count: { select: { employees: true, users: true } }
            }
        });
        res.json(office);
    } catch (error: any) {
        console.error('updateOffice error:', error);
        if (error.code === 'P2002') return res.status(400).json({ message: 'Office already exists in this group' });
        res.status(500).json({ message: 'Error updating office' });
    }
};

export const deleteOffice = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        await (prisma as any).office.delete({ where: { id } });
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting office' });
    }
};

// Categories
export const getCategories = async (req: Request, res: Response) => {
    try {
        const categories = await (prisma as any).assetCategory.findMany({
            orderBy: { accountCode: 'asc' }
        });
        res.json(categories);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching categories' });
    }
};
