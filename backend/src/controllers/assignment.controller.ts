import { Response } from 'express';
import { AssignmentService } from '../services/assignment.service.js';
import { assignmentSchema } from '../schemas/assignment.schema.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { catchAsync } from '../utils/errorHandler.js';

export const getAssignments = catchAsync(async (req: AuthRequest, res: Response) => {
    const search = req.query.search as string;
    const employeeId = req.query.employeeId as string;
    const departmentId = req.query.departmentId as string;
    const officeId = req.query.officeId as string;
    const take = req.query.take as string;
    const assignments = await AssignmentService.getAllAssignments({ search, employeeId, departmentId, officeId, take });
    res.json(assignments);
});

export const assign = catchAsync(async (req: AuthRequest, res: Response) => {
    const data = assignmentSchema.parse(req.body);
    const assignment = await AssignmentService.assignAsset(data, req.user!.id);
    res.status(201).json(assignment);
});

export const returnAsset = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const result = await AssignmentService.returnAsset(id, req.user!.id);
    res.json(result);
});

export const updateAssignment = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const result = await AssignmentService.updateAssignment(id, req.body);
    res.json(result);
});

export const deleteAssignment = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    await AssignmentService.deleteAssignment(id);
    res.status(204).send();
});
