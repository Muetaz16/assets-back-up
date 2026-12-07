import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- MOVING ALL ASSETS TO 1115 ---');
    
    // Find the 1115 category
    const targetCategory = await prisma.assetCategory.findUnique({
        where: { accountCode: '1115' }
    });

    if (!targetCategory) {
        throw new Error('Category 1115 not found!');
    }

    // Fetch all assets, order by purchase date for logical serial assignment
    const assets = await prisma.asset.findMany({
        include: { company: true },
        orderBy: { purchaseDate: 'asc' }
    });

    console.log(`Found ${assets.length} assets to move.`);

    // 1. Temporary renaming & category update
    console.log('Phase 1: Temporarily renaming and moving to 1115...');
    for (const asset of assets) {
        await prisma.asset.update({
            where: { id: asset.id },
            data: { 
                assetCode: `TMPMV-${asset.id}`,
                categoryId: targetCategory.id
            }
        });
    }

    // 2. Assign final, strictly formatted codes under 1115
    console.log('Phase 2: Assigning correct 1115 formatting...');
    let updatedCount = 0;
    
    // Track serials per prefix: 'IpH - 1115 - ' => 1, 2, 3...
    const serialTracker: Record<string, number> = {};

    for (const asset of assets) {
        const companyCode = asset.company?.code || 'IpH';
        const prefix = `${companyCode} - 1115 - `;

        if (!serialTracker[prefix]) {
            serialTracker[prefix] = 1;
        }

        const finalCode = `${prefix}${serialTracker[prefix].toString().padStart(5, '0')}`;
        serialTracker[prefix]++;

        console.log(`Recoding: =>  ${finalCode}`);
        
        await prisma.asset.update({
            where: { id: asset.id },
            data: { assetCode: finalCode }
        });
        
        updatedCount++;
    }

    console.log(`\n🏆 COMPLETELY DONE! Moved ${updatedCount} assets to 'أجهزة حاسوب وملحقاته' (1115).`);
}

main()
    .catch((e) => {
        console.error('ERROR:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
