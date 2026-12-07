import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const OFFICIAL_CATEGORIES = [
    { code: '1111', name: 'الأراضي', short: 'LND' },
    { code: '1112', name: 'المباني', short: 'BLD' },
    { code: '1113', name: 'الآلات والمعدات', short: 'MCH' },
    { code: '1114', name: 'وسائل النقل والانتقال', short: 'TRN' },
    { code: '1115', name: 'أجهزة حاسوب وملحقاته', short: 'CMP' },
    { code: '1116', name: 'اثاث', short: 'FNR' },
    { code: '1117', name: 'تجهيزات مخازن وأمن وسلامة', short: 'SFT' },
    { code: '1118', name: 'معدات و ادوات المطبخ', short: 'KTN' },
    { code: '1119', name: 'مولدات كهربائية', short: 'GEN' },
    { code: '11120', name: 'مكيفات', short: 'AC' },
    { code: '11121', name: 'متنوعة', short: 'MISC' },
    { code: '11122', name: 'أجهزة كهربائية واكترونية', short: 'ELE' }
];

const REMAP_RULES: Record<string, string> = {
    'laptops': '1115',
    'desktops': '1115',
    'servers': '1115',
    'printers': '1115',
    'scanners': '1115',
    'network switches': '1115',
    'wifi access points': '1115',
    'nas': '1115',
    'monitors': '1115',
    'moniters': '1115',
    'tv': '11122',
    'ups': '11122',
    'sim cards': '11121',
    'sim card': '11121'
};

async function main() {
    console.log('--- ENFORCING OFFICAL ARABIC CATEGORIES ---');

    console.log('1. Creating/Updating Official Categories...');
    const officialIds: Record<string, string> = {};
    for (const cat of OFFICIAL_CATEGORIES) {
        const result = await prisma.assetCategory.upsert({
            where: { accountCode: cat.code },
            update: { name: cat.name, shortCode: cat.short },
            create: { accountCode: cat.code, name: cat.name, shortCode: cat.short }
        });
        officialIds[cat.code] = result.id;
        console.log(`Verified: [${cat.code}] ${cat.name}`);
    }

    console.log('\n2. Remapping Existing Assets from Legacy Categories...');
    const allCategories = await prisma.assetCategory.findMany();
    
    let remappedCount = 0;
    
    for (const oldCat of allCategories) {
        // Skip if it's already one of the official ones
        if (OFFICIAL_CATEGORIES.some(c => c.code === oldCat.accountCode)) {
            continue; 
        }

        const oldNameRaw = oldCat.name.toLowerCase().trim();
        // default fallback to 11121 (Miscellaneous) if no direct map
        const targetCode = REMAP_RULES[oldNameRaw] || '11121'; 
        const targetId = officialIds[targetCode];

        const assetsInCat = await prisma.asset.findMany({ where: { categoryId: oldCat.id } });
        if (assetsInCat.length > 0) {
            console.log(`Remapping ${assetsInCat.length} assets from '${oldCat.name}' to Account Code '${targetCode}'...`);
            await prisma.asset.updateMany({
                where: { categoryId: oldCat.id },
                data: { categoryId: targetId }
            });
            remappedCount += assetsInCat.length;
        }

        // Now that the old category is empty, we can safely delete it
        await prisma.assetCategory.delete({ where: { id: oldCat.id } });
        console.log(`Deleted legacy category: '${oldCat.name}'`);
    }

    console.log(`\nDONE! Remapped ${remappedCount} assets.`);
    console.log(`Database is now strictly limited to the ${OFFICIAL_CATEGORIES.length} official categories.`);
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
