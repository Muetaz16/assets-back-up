import prisma from '../utils/prisma.js';
import pkg from '@prisma/client';
const { AssetStatus } = pkg;

export class AssetService {
    static async generateAssetCode(categoryId: string, groupId?: string | null) {
        const category = await (prisma as any).assetCategory.findUnique({
            where: { id: categoryId },
        });
        
        const group = groupId ? await (prisma as any).group.findUnique({
            where: { id: groupId }
        }) : null;

        const groupCode = (group?.shortCode || 'IPH').toUpperCase();
        const accountCode = category?.accountCode || '0000';
        const prefix = `${groupCode} - ${accountCode} - `;

        const lastAsset = await prisma.asset.findFirst({
            where: {
                assetCode: {
                    startsWith: prefix,
                }
            },
            orderBy: {
                assetCode: 'desc',
            },
        });

        let nextNumber = 1;
        if (lastAsset) {
            const parts = lastAsset.assetCode.split(' - ');
            const lastPart = parts[parts.length - 1];
            const lastNumber = parseInt(lastPart);
            if (!isNaN(lastNumber)) {
                nextNumber = lastNumber + 1;
            }
        }

        return `${prefix}${nextNumber.toString().padStart(5, '0')}`;
    }

    static async getAllAssets(filters: any) {
        const { categoryId, status, search, department, officeId, groupId, skip = 0, take = 10 } = filters;

        const where: any = {};
        if (categoryId) where.categoryId = categoryId;
        if (status) where.status = status;
        if (groupId) where.groupId = groupId;
        if (department || officeId) {
            const assignmentConditions: any[] = [];
            
            if (department) {
                assignmentConditions.push({
                    OR: [
                        { department: { equals: department, mode: 'insensitive' } },
                        { Department: { name: { equals: department, mode: 'insensitive' } } },
                        { employee: { department: { equals: department, mode: 'insensitive' } } }
                    ]
                });
            }
            if (officeId) {
                assignmentConditions.push({
                    OR: [
                        { officeId: officeId },
                        { employee: { officeId: officeId } }
                    ]
                });
            }
            
            where.assignments = {
                some: {
                    returnDate: null,
                    AND: assignmentConditions
                }
            };
        }
        if (search) {
            where.OR = [
                { assetCode: { contains: search, mode: 'insensitive' } },
                { brand: { contains: search, mode: 'insensitive' } },
                { model: { contains: search, mode: 'insensitive' } },
                { serialNumber: { contains: search, mode: 'insensitive' } },
                { category: { name: { contains: search, mode: 'insensitive' } } },
                { category: { accountCode: { contains: search, mode: 'insensitive' } } },
                { assignments: { some: { returnDate: null, employee: { fullName: { contains: search, mode: 'insensitive' } } } } },
                { assignments: { some: { returnDate: null, employee: { department: { contains: search, mode: 'insensitive' } } } } },
            ];
        }

        const [assets, total] = await Promise.all([
            prisma.asset.findMany({
                where,
                include: { 
                    category: true,
                    group: { select: { id: true, name: true } },
                    assignments: {
                        where: { returnDate: null },
                        include: { employee: true }
                    }
                },
                skip: Number(skip),
                take: Number(take),
                orderBy: { createdAt: 'desc' },
            }),
            prisma.asset.count({ where }),
        ]);

        return { assets, total };
    }

    static async createAsset(data: any, userId: string) {
        const { categoryName, ...assetData } = data;
        const manualAssetCode = data.assetCode && data.assetCode.trim() !== '' ? data.assetCode : null;

        const normalizedName = categoryName.trim();
        let category = await (prisma as any).assetCategory.findFirst({
            where: { name: { equals: normalizedName, mode: 'insensitive' } }
        });

        if (!category) {
            category = await (prisma as any).assetCategory.findFirst({
                where: { accountCode: { equals: normalizedName } }
            });
        }

        if (!category) {
            let shortCode = normalizedName.substring(0, 2).toUpperCase();
            let counter = 1;
            
            while (await (prisma as any).assetCategory.findUnique({ where: { shortCode } })) {
                shortCode = `${normalizedName.substring(0, 2).toUpperCase()}${counter}`;
                counter++;
            }

            category = await (prisma as any).assetCategory.create({
                data: { 
                    name: normalizedName,
                    shortCode,
                    accountCode: '9000'
                },
            });
        }

        const assetCode = manualAssetCode || await this.generateAssetCode(category.id, assetData.groupId);

        // Uniqueness check for serial number if provided
        if (assetData.serialNumber) {
            const existingWithSerial = await prisma.asset.findFirst({
                where: { serialNumber: assetData.serialNumber }
            });
            if (existingWithSerial) {
                throw new Error(`Serial number "${assetData.serialNumber}" is already registered. Each serial number must be unique.`);
            }
        }

        // Clean up data to avoid Prisma conflicts and handle relations correctly
        const { categoryId: _c, groupId, ...finalAssetData } = assetData;

        return await prisma.asset.create({
            data: {
                ...finalAssetData,
                category: { connect: { id: category.id } },
                ...(groupId && { group: { connect: { id: groupId } } }),
                assetCode,
            },
        });
    }

    static async updateAsset(id: string, data: any) {
        const { categoryName, ...assetData } = data;

        let categoryId = undefined;
        let resolvedCategory: any = null;
        if (categoryName) {
            const normalizedName = categoryName.trim();
            let category = await prisma.assetCategory.findFirst({
                where: { name: { equals: normalizedName, mode: 'insensitive' } }
            });

            if (!category) {
                let shortCode = normalizedName.substring(0, 2).toUpperCase();
                let counter = 1;
                while (await prisma.assetCategory.findUnique({ where: { shortCode } })) {
                    shortCode = `${normalizedName.substring(0, 2).toUpperCase()}${counter}`;
                    counter++;
                }
                category = await prisma.assetCategory.create({
                    data: { name: normalizedName, shortCode },
                });
            }
            categoryId = category.id;
            resolvedCategory = category;
        } else {
            const existingAsset = await prisma.asset.findUnique({
                where: { id },
                include: { category: true }
            });
            resolvedCategory = existingAsset?.category;
        }

        if (assetData.serialNumber) {
            const duplicate = await prisma.asset.findFirst({
                where: {
                    serialNumber: assetData.serialNumber,
                    NOT: { id }
                }
            });
            if (duplicate) {
                throw new Error(`Serial number "${assetData.serialNumber}" is already registered on another asset.`);
            }
        }

        return await prisma.$transaction(async (tx) => {
            const updatedAsset = await tx.asset.update({
                where: { id },
                data: {
                    ...assetData,
                    ...(categoryId && { categoryId }),
                },
            });

            // If status changed to something other than ASSIGNED, remove active assignments
            if (assetData.status && assetData.status !== AssetStatus.ASSIGNED) {
                await tx.assetAssignment.deleteMany({
                    where: {
                        assetId: id,
                    },
                });
            }

            return updatedAsset;
        });
    }

    static async deleteAsset(id: string) {
        return await prisma.asset.delete({
            where: { id },
        });
    }

    static async getAssetById(id: string) {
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
    }

    static async bulkCreateAssets(assetsData: any[], userId: string) {
        const results = {
            success: 0,
            failed: 0,
            errors: [] as string[]
        };

        for (const data of assetsData) {
            try {
                await this.createAsset(data, userId);
                results.success++;
            } catch (err: any) {
                results.failed++;
                results.errors.push(`Row ${results.success + results.failed}: ${err.message}`);
            }
        }

        return results;
    }
}
