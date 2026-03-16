import prisma from './prisma.js';

export const createAuditLog = async (
    performedById: string,
    action: string,
    entityType: string,
    entityId: string
) => {
    return await prisma.auditLog.create({
        data: {
            performedById,
            action,
            entityType,
            entityId,
        },
    });
};
