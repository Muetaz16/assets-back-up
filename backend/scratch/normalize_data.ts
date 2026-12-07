import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Starting Data Normalization ---');

  // 1. Fix Company Code
  const company = await prisma.company.findFirst({
    where: { code: { equals: 'IpH', mode: 'insensitive' } }
  });

  if (company && company.code !== 'IPH') {
    console.log(`Updating company code from "${company.code}" to "IPH"`);
    await prisma.company.update({
      where: { id: company.id },
      data: { code: 'IPH' }
    });
  }

  // 2. Normalize Asset Codes
  const assets = await prisma.asset.findMany();
  console.log(`Analyzing ${assets.length} assets...`);

  for (const asset of assets) {
    const originalCode = asset.assetCode;
    const normalizedCode = originalCode.replace(/^IpH/i, 'IPH');

    if (originalCode !== normalizedCode) {
      console.log(`Normalizing "${originalCode}" -> "${normalizedCode}"`);
      
      try {
        await prisma.asset.update({
          where: { id: asset.id },
          data: { assetCode: normalizedCode }
        });
      } catch (err) {
        console.warn(`Collision detected for "${normalizedCode}". Finding next available number...`);
        // Handle collision by finding next number
        const prefix = normalizedCode.substring(0, normalizedCode.lastIndexOf(' - ') + 3);
        const lastAsset = await prisma.asset.findFirst({
            where: { assetCode: { startsWith: prefix } },
            orderBy: { assetCode: 'desc' }
        });
        
        let nextNum = 1;
        if (lastAsset) {
            const parts = lastAsset.assetCode.split(' - ');
            nextNum = parseInt(parts[parts.length - 1]) + 1;
        }
        const newCode = `${prefix}${nextNum.toString().padStart(5, '0')}`;
        console.log(`Resolved to "${newCode}"`);
        await prisma.asset.update({
          where: { id: asset.id },
          data: { assetCode: newCode }
        });
      }
    }
  }

  console.log('--- Normalization Complete ---');
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
