import prisma from '../utils/prisma.js';

export class DashboardService {
    static async getDashboardStats() {
        const [
            totalAssets,
            inStock,
            assigned,
            maintenance,
            retired,
            scrapped,
            recentAssignments,
            categoryStats,
            deptStats,
            recentRequests
        ] = await Promise.all([
            prisma.asset.count(),
            prisma.asset.count({ where: { status: 'IN_STOCK' } }),
            prisma.asset.count({ where: { status: 'ASSIGNED' } }),
            prisma.asset.count({ where: { status: 'MAINTENANCE' } }),
            prisma.asset.count({ where: { status: 'RETIRED' } }),
            prisma.asset.count({ where: { status: 'SCRAPPED' } }),
            prisma.assetAssignment.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: {
                    asset: { select: { assetCode: true, model: true } },
                    employee: { select: { fullName: true } },
                },
            }),
            prisma.assetCategory.findMany({
                select: {
                    name: true,
                    _count: { select: { assets: true } }
                }
            }),
            prisma.department.findMany({
                select: {
                    name: true,
                    _count: { select: { assignments: { where: { returnDate: null } } } }
                }
            }),
            prisma.assetRequest.findMany({
                take: 5,
                orderBy: { createdAt: 'desc' },
                include: {
                    items: true,
                }
            })
        ]);

        // Fetch requesters for requests manually to bypass enum issues if they exist
        const requesterIds = [...new Set((recentRequests || []).map(r => r?.requesterId).filter(Boolean))];
        if (requesterIds.length > 0) {
            const rawRequesters: any[] = await prisma.$queryRawUnsafe(`
                SELECT id, "fullName" FROM "ITUser" WHERE id IN (${requesterIds.map(id => `'${id}'`).join(',')})
            `);
            const reqMap = new Map(rawRequesters.map(u => [u.id, u]));
            recentRequests.forEach((r: any) => {
                (r as any).requester = reqMap.get(r.requesterId) || null;
            });
        }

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
            recentRequests,
            distributions: {
                categories: categoryStats.map(c => ({ name: c.name, count: c._count.assets })),
                departments: deptStats.map(d => ({ name: d.name, count: d._count.assignments })),
            }
        };
    }
}
