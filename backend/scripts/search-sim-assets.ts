import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    where: {
      OR: [
        { brand: { contains: 'MADAR', mode: 'insensitive' } },
        { brand: { contains: 'SIM', mode: 'insensitive' } },
        { model: { contains: 'SIM', mode: 'insensitive' } },
        { model: { contains: '92', mode: 'insensitive' } },
        { brand: { contains: 'شريحة', mode: 'insensitive' } }
      ]
    },
    include: { category: true }
  });

  console.log('Potential SIM Card assets:');
  assets.forEach(a => {
    console.log(`[${a.assetCode}] Brand: ${a.brand}, Model: ${a.model}, Cat: ${a.category.accountCode}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
