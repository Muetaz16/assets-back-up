import pkg from '@prisma/client';
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function main() {
    console.log('Starting IPH Migration...');

    // 1. Create IPH company if it doesn't exist
    let iph = await (prisma as any).company.findUnique({ where: { name: 'IPH' } });
    if (!iph) {
        console.log('Creating "IPH" company...');
        iph = await (prisma as any).company.create({ data: { name: 'IPH' } });
    }
    const iphId = iph.id;
    console.log(`IPH Company ID: ${iphId}`);

    // 2. Link all existing Groups to IPH (where not already linked)
    const groups = await (prisma as any).group.updateMany({
        where: { companyId: null },
        data: { companyId: iphId }
    });
    console.log(`Updated ${groups.count} groups -> IPH`);

    // 3. Link all existing Assets to IPH
    const assets = await (prisma as any).asset.updateMany({
        where: { companyId: null },
        data: { companyId: iphId }
    });
    console.log(`Updated ${assets.count} assets -> IPH`);

    // 4. Link all existing Assignments to IPH
    const assignments = await (prisma as any).assetAssignment.updateMany({
        where: { companyId: null },
        data: { companyId: iphId }
    });
    console.log(`Updated ${assignments.count} assignments -> IPH`);

    console.log('Migration complete! All existing records now belong to IPH.');
}

main()
    .catch((e) => { console.error(e); process.exit(1); })
    .finally(async () => { await prisma.$disconnect(); });
