import prisma from '../utils/prisma.js';
import pkg from '@prisma/client';
const { AssetStatus } = pkg;

export const generateAssetCode = async (categoryId: string) => {
    const category = await prisma.assetCategory.findUnique({
        where: { id: categoryId },
    });
    
    const shortCode = category?.shortCode || 'GN';
    const prefix = `ITU-${shortCode}-`;

    const lastAsset = await prisma.asset.findFirst({
        where: {
            assetCode: {
                startsWith: prefix,
            },
        },
        orderBy: {
            assetCode: 'desc',
        },
    });

    let nextNumber = 1;
    if (lastAsset) {
        // Extract the number part: ITU-LP-0045 -> parts: ['ITU', 'LP', '0045']
        const parts = lastAsset.assetCode.split('-');
        const lastPart = parts[parts.length - 1];
        const lastNumber = parseInt(lastPart);
        if (!isNaN(lastNumber)) {
            nextNumber = lastNumber + 1;
        }
    }

    return `${prefix}${nextNumber.toString().padStart(4, '0')}`;
};


export const getAllAssets = async (filters: any) => {
    const { categoryId, status, search, skip = 0, take = 10 } = filters;

    const where: any = {};
    if (categoryId) where.categoryId = categoryId;
    if (status) where.status = status;
    if (search) {
        where.OR = [
            { assetCode: { contains: search, mode: 'insensitive' } },
            { brand: { contains: search, mode: 'insensitive' } },
            { model: { contains: search, mode: 'insensitive' } },
            { serialNumber: { contains: search, mode: 'insensitive' } },
            { category: { name: { contains: search, mode: 'insensitive' } } },
        ];
    }

    const [assets, total] = await Promise.all([
        prisma.asset.findMany({
            where,
            include: { category: true },
            skip: Number(skip),
            take: Number(take),
            orderBy: { createdAt: 'desc' },
        }),
        prisma.asset.count({ where }),
    ]);

    return { assets, total };
};

export const createAsset = async (data: any, userId: string) => {
    const { categoryName, ...assetData } = data;
    const manualAssetCode = data.assetCode && data.assetCode.trim() !== '' ? data.assetCode : null;

    // Find or create category
    const category = await prisma.assetCategory.upsert({
        where: { name: categoryName },
        update: {},
        create: { 
            name: categoryName,
            shortCode: categoryName.substring(0, 2).toUpperCase() // Default shortcode
        },
    });

    const assetCode = manualAssetCode || await generateAssetCode(category.id);
    const asset = await prisma.asset.create({
        data: {
            ...assetData,
            categoryId: category.id,
            assetCode,
        },
    });

    return asset;
};


export const updateAsset = async (id: string, data: any) => {
    const { categoryName, ...assetData } = data;

    // Find or create category if categoryName is provided
    let categoryId = undefined;
    if (categoryName) {
        const category = await prisma.assetCategory.upsert({
            where: { name: categoryName },
            update: {},
            create: { 
                name: categoryName,
                shortCode: categoryName.substring(0, 2).toUpperCase()
            },
        });
        categoryId = category.id;
    }

    return await prisma.asset.update({
        where: { id },
        data: {
            ...assetData,
            ...(categoryId && { categoryId }),
        },
    });
};


export const deleteAsset = async (id: string) => {
    return await prisma.asset.delete({
        where: { id },
    });
};


export const getAssetById = async (id: string) => {
    return await prisma.asset.findUnique({
        where: { id },
        include: { 
            category: true,
            assignments: {
                where: { returnDate: null },
                include: { employee: true },
                orderBy: { assignedDate: 'desc' },
                take: 1
            }
        },
    });
};
