import prisma from '../utils/prisma.js';
import pkg from '@prisma/client';
const { AssetStatus } = pkg;
import { createAuditLog } from '../utils/audit.js';

export class AssignmentService {
    static async assignAsset(data: any, userId: string) {
        const { assetId, employeeId, conditionNotes, accountable, responsible, department, unit, requestNo } = data;

        return await prisma.$transaction(async (tx) => {
            const asset = await tx.asset.findUnique({ where: { id: assetId } });
            if (!asset || asset.status !== AssetStatus.IN_STOCK) {
                throw new Error('Asset is not available for assignment');
            }

            const groupId = data.groupId || null;

            const assignment = await (tx as any).assetAssignment.create({
                data: {
                    assetId,
                    employeeId: employeeId || null,
                    conditionNotes,
                    accountable,
                    responsible,
                    groupId: groupId,
                    officeId: data.officeId || null,
                    departmentId: data.departmentId || null,
                    unitId: data.unitId || null,
                    department,
                    unit,
                    subLocation: data.subLocation || null,
                    requestNo,
                    assignedDate: data.assignedDate ? new Date(data.assignedDate) : new Date(),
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
    }

    static async returnAsset(assignmentId: string, userId: string) {
        return await prisma.$transaction(async (tx) => {
            const assignment = await tx.assetAssignment.findUnique({
                where: { id: assignmentId },
            });

            if (!assignment) {
                throw new Error('Assignment not found');
            }

            // Instead of updating returnDate, we delete the record to satisfy "track only last state"
            await tx.assetAssignment.delete({
                where: { id: assignmentId },
            });

            await tx.asset.update({
                where: { id: assignment.assetId },
                data: { status: AssetStatus.IN_STOCK },
            });

            await createAuditLog(userId, 'RETURN', 'Asset', assignment.assetId);

            return { success: true };
        });
    }

    static async getAllAssignments(filters: any = {}) {
        const { search, employeeId, departmentId } = filters;
        const where: any = {};

        if (employeeId) {
            if (employeeId === 'all_employees') {
                where.employeeId = { not: null };
            } else {
                where.employeeId = employeeId;
            }
        }

        if (departmentId) {
            if (departmentId === 'all_departments') {
                where.OR = [
                    { departmentId: { not: null } },
                    { department: { not: '' } }
                ];
            } else {
                where.departmentId = departmentId;
            }
        }

        if (filters.officeId) {
            where.officeId = filters.officeId;
        }

        if (search) {
            where.OR = [
                { employee: { fullName: { contains: search, mode: 'insensitive' } } },
                { asset: { assetCode: { contains: search, mode: 'insensitive' } } },
                { asset: { brand: { contains: search, mode: 'insensitive' } } },
                { asset: { model: { contains: search, mode: 'insensitive' } } },
                { asset: { serialNumber: { contains: search, mode: 'insensitive' } } },
                { asset: { category: { name: { contains: search, mode: 'insensitive' } } } },
                { department: { contains: search, mode: 'insensitive' } },
                { unit: { contains: search, mode: 'insensitive' } },
            ];
        }

        const [assignments, total] = await Promise.all([
            prisma.assetAssignment.findMany({
                where,
                take: filters.take ? parseInt(filters.take) : undefined,
                include: {
                    asset: {
                        include: {
                            category: true
                        }
                    },
                    employee: true,
                    Office: true,
                    Department: true,
                    Unit: true,
                    Group: true,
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
    }

    static async updateAssignment(id: string, data: any) {
        const groupId = data.groupId || null;
        
        return await prisma.assetAssignment.update({
            where: { id },
            data: {
                employeeId: data.employeeId || null,
                assignedDate: data.assignedDate ? new Date(data.assignedDate) : undefined,
                conditionNotes: data.conditionNotes,
                accountable: data.accountable,
                responsible: data.responsible,
                groupId: groupId,
                officeId: data.officeId || null,
                departmentId: data.departmentId || null,
                unitId: data.unitId || null,
                department: data.department,
                unit: data.unit,
                subLocation: data.subLocation,
                requestNo: data.requestNo,
            },
        });
    }

    static async deleteAssignment(id: string) {
        return await prisma.$transaction(async (tx) => {
            const assignment = await tx.assetAssignment.findUnique({
                where: { id },
            });

            if (!assignment) {
                throw new Error('Assignment not found');
            }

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
    }
}
