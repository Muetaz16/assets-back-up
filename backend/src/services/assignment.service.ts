import prisma from '../utils/prisma.js';
import pkg from '@prisma/client';
const { AssetStatus } = pkg;
import { createAuditLog } from '../utils/audit.js';

export const assignAsset = async (data: any, userId: string) => {
    const { assetId, employeeId, conditionNotes, accountable, responsible, company, department, unit, requestNo } = data;

    return await prisma.$transaction(async (tx) => {
        // Check if asset is available
        const asset = await tx.asset.findUnique({ where: { id: assetId } });
        if (!asset || asset.status !== AssetStatus.IN_STOCK) {
            throw new Error('Asset is not available for assignment');
        }

        const assignment = await tx.assetAssignment.create({
            data: {
                assetId,
                employeeId,
                conditionNotes,
                accountable,
                responsible,
                company,
                department,
                unit,
                requestNo,
                assignedById: userId,
            },
        });

        await tx.asset.update({
            where: { id: assetId },
            data: { status: AssetStatus.ASSIGNED },
        });

        await createAuditLog(userId, 'ASSIGN', 'Asset', assetId);

        return assignment;
    });
};

export const returnAsset = async (assignmentId: string, userId: string, conditionNotes?: string) => {
    return await prisma.$transaction(async (tx) => {
        const assignment = await tx.assetAssignment.findUnique({
            where: { id: assignmentId },
        });

        if (!assignment || assignment.returnDate) {
            throw new Error('Assignment not found or already returned');
        }

        const updatedAssignment = await tx.assetAssignment.update({
            where: { id: assignmentId },
            data: {
                returnDate: new Date(),
                conditionNotes: conditionNotes || assignment.conditionNotes,
            },
        });

        await tx.asset.update({
            where: { id: assignment.assetId },
            data: { status: AssetStatus.IN_STOCK },
        });

        await createAuditLog(userId, 'RETURN', 'Asset', assignment.assetId);

        return updatedAssignment;
    });
};

export const getAllAssignments = async (filters: any = {}) => {
    const { search } = filters;
    const where: any = {};

    if (search) {
        where.OR = [
            { employee: { fullName: { contains: search, mode: 'insensitive' } } },
            { asset: { assetCode: { contains: search, mode: 'insensitive' } } },
            { asset: { brand: { contains: search, mode: 'insensitive' } } },
            { asset: { model: { contains: search, mode: 'insensitive' } } },
            { asset: { serialNumber: { contains: search, mode: 'insensitive' } } },
            { asset: { category: { name: { contains: search, mode: 'insensitive' } } } },
        ];
    }

    const [assignments, total] = await Promise.all([
        prisma.assetAssignment.findMany({
            where,
            include: {
                asset: {
                    include: {
                        category: true
                    }
                },
                employee: true,
                assignedBy: {
                    select: {
                        fullName: true,
                        email: true,
                    }
                }
            },
            orderBy: {
                createdAt: 'desc'
            }
        }),
        prisma.assetAssignment.count({ where })
    ]);

    return { assignments, total };
};

export const updateAssignment = async (id: string, data: any) => {
    return await prisma.assetAssignment.update({
        where: { id },
        data: {
            employeeId: data.employeeId,
            conditionNotes: data.conditionNotes,
            accountable: data.accountable,
            responsible: data.responsible,
            company: data.company,
            department: data.department,
            unit: data.unit,
            requestNo: data.requestNo,
        },
    });
};

export const deleteAssignment = async (id: string) => {
    return await prisma.$transaction(async (tx) => {
        const assignment = await tx.assetAssignment.findUnique({
            where: { id },
        });

        if (!assignment) {
            throw new Error('Assignment not found');
        }

        // If assignment was active, mark asset as IN_STOCK
        if (!assignment.returnDate) {
            await tx.asset.update({
                where: { id: assignment.assetId },
                data: { status: AssetStatus.IN_STOCK },
            });
        }

        return await tx.assetAssignment.delete({
            where: { id },
        });
    });
};
