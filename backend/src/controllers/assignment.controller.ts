import { Response } from 'express';
import * as assignmentService from '../services/assignment.service.js';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth.middleware.js';

const assignSchema = z.object({
    assetId: z.string().uuid(),
    employeeId: z.string().uuid(),
    conditionNotes: z.string().optional(),
});

export const getAssignments = async (req: AuthRequest, res: Response) => {
    try {
        const search = req.query.search as string;
        const assignments = await assignmentService.getAllAssignments({ search });
        res.json(assignments);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching assignments' });
    }
};

export const assign = async (req: AuthRequest, res: Response) => {
    try {
        const data = assignSchema.parse(req.body);
        const assignment = await assignmentService.assignAsset(data, req.user!.id);
        res.status(201).json(assignment);
    } catch (error: any) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ errors: error.errors });
        }
        res.status(400).json({ message: error.message || 'Error assigning asset' });
    }
};

export const returnAsset = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const { conditionNotes } = req.body;
        const result = await assignmentService.returnAsset(id, req.user!.id, conditionNotes);
        res.json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message || 'Error returning asset' });
    }
};

export const updateAssignment = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const result = await assignmentService.updateAssignment(id, req.body);
        res.json(result);
    } catch (error: any) {
        res.status(400).json({ message: error.message || 'Error updating assignment' });
    }
};

export const deleteAssignment = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        await assignmentService.deleteAssignment(id);
        res.status(204).send();
    } catch (error: any) {
        res.status(400).json({ message: error.message || 'Error deleting assignment' });
    }
};
