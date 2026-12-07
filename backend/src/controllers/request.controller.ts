import { Response } from 'express';
import { RequestService } from '../services/request.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { requestSchema } from '../schemas/request.schema.js';
import { generateRequestFormWord } from '../utils/word.js';
import { catchAsync, AppError } from '../utils/errorHandler.js';

export const getRequests = catchAsync(async (req: AuthRequest, res: Response) => {
    const user = req.user as any;
    const { role, departmentId, id } = user;
    let filters: any = {};

    if (user.canViewAssets || role === 'ADMIN' || role === 'ASSET_MANAGER') {
        filters = {};
    } else if (user.canApproveAsOOSD) {
        filters = { status: { in: ['PENDING_OOSD_APPROVAL', 'APPROVED'] } };
    } else if (role === 'HEAD_DIRECTOR') {
        filters = { status: { in: ['PENDING_OOSD_APPROVAL', 'APPROVED'] } };
    } else if (user.canApproveAsDeptHead || role === 'DEPT_HEAD') {
        filters = {
            OR: [
                { requesterId: id },
                { departmentId: departmentId }
            ]
        };
    } else {
        filters.requesterId = id;
    }

    const requests = await RequestService.getAllRequests(filters);
    res.json(requests);
});

export const createRequest = catchAsync(async (req: AuthRequest, res: Response) => {
    const data = requestSchema.parse(req.body);
    const { role, id } = req.user!;
    
    let initialStatus = 'PENDING_DEPT_APPROVAL';
    if (role === 'ADMIN') {
        initialStatus = 'APPROVED';
    } else if (role === 'ASSET_MANAGER') {
        initialStatus = 'PENDING_OOSD_APPROVAL';
    } else if (role === 'DEPT_HEAD') {
        initialStatus = 'PENDING_IT_APPROVAL';
    }

    const requesterOrg = req.user as any;

    const request = await RequestService.createRequest({
        ...data,
        status: initialStatus,
        requesterId: id,
        groupId: requesterOrg.groupId || data.groupId,
        departmentId: requesterOrg.departmentId || data.departmentId,
        unitId: requesterOrg.unitId || data.unitId,
        department: requesterOrg.department || data.department,
        unit: requesterOrg.unit || data.unit,
    });
    res.status(201).json(request);
});

export const getRequest = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const request = await RequestService.getRequestById(id);
    if (!request) throw new AppError('Request not found', 404);
    res.json(request);
});

export const updateRequest = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const data = requestSchema.partial().parse(req.body);
    const request = await RequestService.updateRequest(id, data);
    res.json(request);
});

export const deleteRequest = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    await RequestService.deleteRequest(id);
    res.status(204).send();
});

export const approveRequest = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const user = req.user as any;
    const request = await RequestService.getRequestById(id);

    if (!request) throw new AppError('Request not found', 404);

    let nextStatus = request.status;
    if ((user.canApproveAsDeptHead || user.role === 'DEPT_HEAD') && request.status === 'PENDING_DEPT_APPROVAL') {
        if (user.departmentId !== (request as any).departmentId) {
            throw new AppError('You can only approve requests from your own department', 403);
        }
        nextStatus = 'PENDING_OOSD_APPROVAL';
    } else if ((user.canApproveAsOOSD || user.role === 'OOSD' || user.role === 'ADMIN') && (request.status === 'PENDING_OOSD_APPROVAL' || request.status === 'PENDING_DIRECTOR_APPROVAL')) {
        nextStatus = 'APPROVED';
    } else {
        throw new AppError('You do not have permission to approve this request in its current state', 403);
    }

    const updated = await RequestService.updateRequest(id, { status: nextStatus });
    res.json(updated);
});

export const rejectRequest = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const user = req.user as any;
    const request = await RequestService.getRequestById(id);

    if (!request) throw new AppError('Request not found', 404);

    const isDeptHeadTurn = (user.canApproveAsDeptHead || user.role === 'DEPT_HEAD') && request.status === 'PENDING_DEPT_APPROVAL' && user.departmentId === (request as any).departmentId;
    const isITTurn = (user.canApproveAsAssetManager || user.role === 'ASSET_MANAGER' || user.role === 'ADMIN') && request.status === 'PENDING_IT_APPROVAL';
    const isOOSDTurn = (user.canApproveAsOOSD || user.role === 'OOSD' || user.role === 'ADMIN') && (request.status === 'PENDING_OOSD_APPROVAL' || request.status === 'PENDING_DIRECTOR_APPROVAL');

    if (isDeptHeadTurn || isITTurn || isOOSDTurn) {
        const updated = await RequestService.updateRequest(id, { status: 'REJECTED' });
        res.json(updated);
    } else {
        throw new AppError('You do not have permission to reject this request', 403);
    }
});

export const exportWord = catchAsync(async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const request = await RequestService.getRequestById(id);

    if (!request) throw new AppError('Request not found', 404);

    const buffer = await generateRequestFormWord(request);
    const filename = `${request.requestNumber}.docx`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.send(buffer);
});

export const exportBuyingList = catchAsync(async (req: AuthRequest, res: Response) => {
    const id = req.params.id;
    const request = await RequestService.getRequestById(id);

    if (!request) throw new AppError('Request not found', 404);

    const buyingItems = (request.items as any[]).filter(item => item.isInStock === false);
    if (buyingItems.length === 0) {
        throw new AppError('No items to buy in this request', 400);
    }

    const buyingRequest = { ...request, items: buyingItems };
    const buffer = await generateRequestFormWord(buyingRequest);

    const filename = `BUYING_LIST_${request.requestNumber}.docx`;
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.send(buffer);
});
