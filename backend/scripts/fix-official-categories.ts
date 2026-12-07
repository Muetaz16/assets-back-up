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

async function main() {
    console.log('--- ENFORCING OFFICIAL ARABIC CATEGORIES ---');

    for (const cat of OFFICIAL_CATEGORIES) {
        // Try to find by accountCode first
        const existing = await prisma.assetCategory.findUnique({
            where: { accountCode: cat.code }
        });

        if (existing) {
            console.log(`Updating category: [${cat.code}] ${cat.name}`);
            await prisma.assetCategory.update({
                where: { id: existing.id },
                data: {
                    name: cat.name,
                    shortCode: cat.short
                }
            });
        } else {
            // Check if it exists by name (to avoid duplicates if code changed)
            const byName = await prisma.assetCategory.findUnique({
                where: { name: cat.name }
            });

            if (byName) {
                console.log(`Updating category code for ${cat.name}: -> ${cat.code}`);
                await prisma.assetCategory.update({
                    where: { id: byName.id },
                    data: {
                        accountCode: cat.code,
                        shortCode: cat.short
                    }
                });
            } else {
                console.log(`Creating missing category: [${cat.code}] ${cat.name}`);
                await prisma.assetCategory.create({
                    data: {
                        accountCode: cat.code,
                        name: cat.name,
                        shortCode: cat.short
                    }
                });
            }
        }
    }

    console.log('--- CATEGORIES SYNC COMPLETE ---');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
