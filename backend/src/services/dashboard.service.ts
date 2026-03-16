import prisma from '../utils/prisma.js';
import pkg from '@prisma/client';
const { AssetStatus } = pkg;

export const getDashboardStats = async () => {
    const [totalAssets, inStock, assigned, maintenance, retired, scrapped] = await Promise.all([
        prisma.asset.count(),
        prisma.asset.count({ where: { status: AssetStatus.IN_STOCK } }),
        prisma.asset.count({ where: { status: AssetStatus.ASSIGNED } }),
        prisma.asset.count({ where: { status: AssetStatus.MAINTENANCE } }),
        prisma.asset.count({ where: { status: AssetStatus.RETIRED } }),
        prisma.asset.count({ where: { status: AssetStatus.SCRAPPED } }),
    ]);

    const recentAssignments = await prisma.assetAssignment.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        include: {
            asset: { select: { assetCode: true, model: true } },
            employee: { select: { fullName: true } },
        },
    });

    return {
        stats: {
            totalAssets,
            inStock,
            assigned,
            maintenance,
            retired,
            scrapped,
        },
        recentAssignments,
    };
};
