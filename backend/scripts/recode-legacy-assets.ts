import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    console.log('--- RECODING LEGACY ASSETS ENTIRELY ---');
    
    // Fetch all assets, order by purchase date for logical serial assignment
    const assets = await prisma.asset.findMany({
        include: { category: true, company: true },
        orderBy: { purchaseDate: 'asc' }
    });

    console.log(`Found ${assets.length} assets.`);

    // 1. Temporary renaming to prevent UNIQUE constraint violations
    console.log('Phase 1: Temporarily renaming assets to allow for clean wipe...');
    for (const asset of assets) {
        await prisma.asset.update({
            where: { id: asset.id },
            data: { assetCode: `TMP-${asset.id}` }
        });
    }

    // 2. Assign final, strictly formatted codes
    console.log('Phase 2: Assigning correct formatting...');
    let updatedCount = 0;
    
    // Track serials per prefix: 'IpH - 1115 - ' => 1, 2, 3...
    const serialTracker: Record<string, number> = {};

    for (const asset of assets) {
        if (!asset.category) continue;
        
        const companyCode = asset.company?.code || 'IpH';
        const accountCode = asset.category.accountCode || '0000';
        const prefix = `${companyCode} - ${accountCode} - `;

        if (!serialTracker[prefix]) {
            serialTracker[prefix] = 1;
        }

        const finalCode = `${prefix}${serialTracker[prefix].toString().padStart(5, '0')}`;
        serialTracker[prefix]++;

        console.log(`Recoding: ${asset.assetCode}  =>  ${finalCode}`);
        
        await prisma.asset.update({
            where: { id: asset.id },
            data: { assetCode: finalCode }
        });
        
        updatedCount++;
    }

    console.log(`\n🏆 COMPLETELY DONE! Cleaned and recoded ${updatedCount} assets.`);
    console.log('All traces of legacy laptop/desktop acronyms have been permanently erased from the database.');
}

main()
    .catch((e) => {
        console.error('ERROR:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
