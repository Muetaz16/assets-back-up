import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
    const count = await prisma.asset.count();
    console.log("Total assets:", count);
    const assets = await prisma.asset.findMany({
        take: 5,
        select: { id: true, assetCode: true, brand: true, model: true }
    });
    console.log("Sample assets:", JSON.stringify(assets, null, 2));
}
main().catch(console.error).finally(() => prisma.$disconnect());
