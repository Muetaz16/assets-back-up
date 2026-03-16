import { Response } from 'express';
import * as requestService from '../services/request.service.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { z } from 'zod';
import { generateRequestFormWord } from '../utils/word.js';

const requestItemSchema = z.object({
    itemDescription: z.string().min(1),
    unit: z.string().min(1),
    requestedQty: z.coerce.number().int().positive(),
    receivedQty: z.coerce.number().int().optional().nullable(),
    isAsset: z.boolean().optional().default(true),
    remarks: z.string().optional().nullable(),
});

const requestSchema = z.object({
    recipientName: z.string().min(1),
    unit: z.string().min(1),
    department: z.string().min(1),
    site: z.string().min(1),
    receiveDate: z.string().pipe(z.coerce.date()).optional(),
    items: z.array(requestItemSchema).min(1),
    status: z.string().optional(),
});

export const getRequests = async (req: AuthRequest, res: Response) => {
    try {
        const requests = await requestService.getAllRequests();
        res.json(requests);
    } catch (error) {
        console.error('Fetch Requests Error:', error);
        res.status(500).json({ message: 'Error fetching requests' });
    }
};

export const createRequest = async (req: AuthRequest, res: Response) => {
    try {
        const data = requestSchema.parse(req.body);
        const request = await requestService.createRequest(data);
        res.status(201).json(request);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ errors: error.errors });
        }
        console.error('Create Request Error:', error);
        res.status(500).json({ message: 'Error creating request' });
    }
};

export const getRequest = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const request = await requestService.getRequestById(id);
        if (!request) {
            return res.status(404).json({ message: 'Request not found' });
        }
        res.json(request);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching request' });
    }
};

export const updateRequest = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const data = requestSchema.partial().parse(req.body);
        const request = await requestService.updateRequest(id, data);
        res.json(request);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ errors: error.errors });
        }
        console.error('Update Request Error:', error);
        res.status(500).json({ message: 'Error updating request' });
    }
};

export const deleteRequest = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        await requestService.deleteRequest(id);
        res.status(204).send();
    } catch (error) {
        res.status(500).json({ message: 'Error deleting request' });
    }
};

export const exportWord = async (req: AuthRequest, res: Response) => {
    try {
        const id = req.params.id;
        const request = await requestService.getRequestById(id);

        if (!request) {
            return res.status(404).send('Request not found');
        }

        const buffer = await generateRequestFormWord(request);

        const filename = `${request.requestNumber}.docx`;
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
        res.send(buffer);
    } catch (error) {
        console.error('Word export error:', error);
        res.status(500).send('Error generating Word document');
    }
};
