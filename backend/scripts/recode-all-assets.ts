import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('--- GLOBAL ASSET RECODING (TWO-PASS) ---');

    const assets = await prisma.asset.findMany();
    
    console.log(`Pass 1: Adding temporary prefix to all ${assets.length} assets...`);
    for (const asset of assets) {
        await prisma.asset.update({
            where: { id: asset.id },
            data: { assetCode: `TEMP-${asset.id.substring(0, 8)}-${asset.assetCode}` }
        });
    }

    const categories = await prisma.assetCategory.findMany({
        orderBy: { accountCode: 'asc' }
    });

    console.log('Pass 2: Applying final codes...');
    for (const cat of categories) {
        const catAssets = await prisma.asset.findMany({
            where: { categoryId: cat.id },
            orderBy: { createdAt: 'asc' }
        });

        if (catAssets.length === 0) continue;

        console.log(`Recoding category ${cat.name} (${cat.accountCode})...`);

        let sequence = 1;
        for (const asset of catAssets) {
            const newCode = `IPH - ${cat.accountCode} - ${sequence.toString().padStart(5, '0')}`;
            await prisma.asset.update({
                where: { id: asset.id },
                data: { assetCode: newCode }
            });
            sequence++;
        }
    }

    console.log('--- RECODING COMPLETE ---');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
