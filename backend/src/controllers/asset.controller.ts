import { Request, Response } from 'express';
import * as assetService from '../services/asset.service.js';
import { z } from 'zod';
import { AuthRequest } from '../middleware/auth.middleware.js';

const assetSchema = z.object({
    assetCode: z.preprocess((val) => val === '' ? undefined : val, z.string().optional()),
    categoryName: z.string().min(1),
    brand: z.string().min(1),
    model: z.string().min(1),
    serialNumber: z.string().min(1),
    specs: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
    macAddress: z.preprocess((val) => val === '' ? null : val, z.string().nullable().optional()),
    purchaseDate: z.string().pipe(z.coerce.date()),
    warrantyExpiry: z.preprocess((val) => val === '' ? null : val, z.union([z.string().pipe(z.coerce.date()), z.date()]).nullable().optional()),
    status: z.enum(['IN_STOCK', 'ASSIGNED', 'MAINTENANCE', 'RETIRED']).optional(),
});

export const getAssets = async (req: Request, res: Response) => {
    try {
        const filters = {
            categoryId: req.query.categoryId as string,
            status: req.query.status as any,
            search: req.query.search as string,
            skip: req.query.skip,
            take: req.query.take,
        };
        const result = await assetService.getAllAssets(filters);
        res.json(result);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching assets' });
    }
};

export const createAsset = async (req: AuthRequest, res: Response) => {
    try {
        const data = assetSchema.parse(req.body);
        const asset = await assetService.createAsset(data, req.user!.id);
        res.status(201).json(asset);
    } catch (error) {
        if (error instanceof z.ZodError) {
            console.error('Asset Validation Error:', error.errors);
            return res.status(400).json({ errors: error.errors });
        }
        console.error('Error creating asset:', error);
        res.status(500).json({ message: 'Error creating asset' });
    }
};

export const updateAsset = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const data = assetSchema.partial().parse(req.body);
        const asset = await assetService.updateAsset(id, data);
        res.json(asset);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return res.status(400).json({ errors: error.errors });
        }
        res.status(500).json({ message: 'Error updating asset' });
    }
};

export const deleteAsset = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        await assetService.deleteAsset(id);
        res.status(204).send();
    } catch (error: any) {
        res.status(400).json({ message: error.message || 'Error deleting asset' });
    }
};

export const getAssetPublic = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const asset = await assetService.getAssetById(id);
        if (!asset) return res.status(404).json({ message: 'Asset not found' });
        res.json(asset);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching asset' });
    }
};
