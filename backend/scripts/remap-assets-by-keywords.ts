import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const REMAP_RULES = [
    // 1. Computers and Accessories (1115)
    { keywords: ['laptop', 'desktop', 'pc', 'computer', 'hp', 'dell', 'asus', 'lenovo', 'macbook', 'monitor', 'keyboard', 'mouse', 'printer', 'scanner', 'laserjet', 'victus', 'zenbook', 'nitro', 'predator', 'legion'], targetCode: '1115' },

    // 2. SIM cards and telecom (11121)
    { keywords: ['sim card', 'شريحة', 'al madar', 'madar', '92', 'ليبيانا', 'ltt'], targetCode: '11121' },
    
    // 3. Furniture (11116) - WAIT, furniture is 1116 or 11116? Checking... it's 1116.
    { keywords: ['furniture', 'table', 'chair', 'desk', 'طاولة', 'كرسي', 'كنبة', 'مكتب', 'دولاب', 'أرشيف'], targetCode: '1116' },
    
    // 4. Air Conditioners (11120)
    { keywords: ['air conditioner', 'مكيف', 'تكييف'], targetCode: '11120' },
    
    // 5. Generators (11119)
    { keywords: ['generator', 'مولد'], targetCode: '11119' },

    // 6. Electrical/Electronic (11122)
    { keywords: ['television', 'تلفزيون', 'fridge', 'refrigerator', 'ثلاجة', 'camera', 'كاميرا', 'ups', 'power supply', 'بطارية'], targetCode: '11122' },
];

async function main() {
    console.log('--- REFINED REMAPPING ASSETS BY KEYWORDS (V3) ---');

    const categories = await prisma.assetCategory.findMany();
    const catMap = new Map(categories.map(c => [c.accountCode, c]));

    const assets = await prisma.asset.findMany({
        include: { category: true }
    });

    let movedCount = 0;
    for (const asset of assets) {
        const textToSearch = `${asset.brand} ${asset.model} ${asset.specs || ''}`.toLowerCase();
        
        let targetCode: string | null = null;
        for (const rule of REMAP_RULES) {
            if (rule.keywords.some(k => textToSearch.includes(k.toLowerCase()))) {
                targetCode = rule.targetCode;
                break;
            }
        }

        if (targetCode && asset.category.accountCode !== targetCode) {
            const targetCat = catMap.get(targetCode);
            if (targetCat) {
                console.log(`Remapping Asset ${asset.assetCode}: [${asset.brand} ${asset.model}] -> ${targetCat.name} (${targetCat.accountCode})`);
                await prisma.asset.update({
                    where: { id: asset.id },
                    data: { categoryId: targetCat.id }
                });
                movedCount++;
            } else {
                console.warn(`Target category ${targetCode} not found in DB!`);
            }
        }
    }

    console.log(`--- REMAPPING COMPLETE: ${movedCount} assets moved ---`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
