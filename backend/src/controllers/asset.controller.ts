import { Request, Response } from 'express';
import { AssetService } from '../services/asset.service.js';
import { assetCreateSchema, assetUpdateSchema } from '../schemas/asset.schema.js';
import { AuthRequest } from '../middleware/auth.middleware.js';
import { catchAsync, AppError } from '../utils/errorHandler.js';

export const getAssets = catchAsync(async (req: Request, res: Response) => {
    const filters = {
        categoryId: req.query.categoryId as string,
        status: req.query.status as any,
        department: req.query.department as string,
        officeId: req.query.officeId as string,
        companyId: req.query.companyId as string,
        search: req.query.search as string,
        skip: req.query.skip,
        take: req.query.take,
    };
    const result = await AssetService.getAllAssets(filters);
    res.json(result);
});

export const createAsset = catchAsync(async (req: AuthRequest, res: Response) => {
    const data = assetCreateSchema.parse(req.body);
    const asset = await AssetService.createAsset(data, req.user!.id);
    res.status(201).json(asset);
});

export const updateAsset = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    const data = assetUpdateSchema.parse(req.body);
    const asset = await AssetService.updateAsset(id, data);
    res.json(asset);
});

export const deleteAsset = catchAsync(async (req: AuthRequest, res: Response) => {
    const { id } = req.params;
    await AssetService.deleteAsset(id);
    res.status(204).send();
});

export const bulkCreateAssets = catchAsync(async (req: AuthRequest, res: Response) => {
    const { assets } = req.body;
    if (!Array.isArray(assets)) throw new AppError('Expected an array of assets', 400);

    const results = await AssetService.bulkCreateAssets(assets, req.user!.id);
    res.json(results);
});

export const getAssetPublic = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const asset = await AssetService.getAssetById(id);
    if (!asset) throw new AppError('Asset not found', 404);
    res.json(asset);
});

export const getQRCode = catchAsync(async (req: Request, res: Response) => {
    const { id } = req.params;
    const asset = await AssetService.getAssetById(id);
    if (!asset) throw new AppError('Asset not found', 404);

    const { generateQRCodeDataURL } = await import('../utils/qr.js');
    // Encode the public view URL
    const publicUrl = `${process.env.FRONTEND_URL || 'http://localhost:5170'}/asset/${id}`;
    const qrCode = await generateQRCodeDataURL(publicUrl);

    res.json({ qrCode });
});
