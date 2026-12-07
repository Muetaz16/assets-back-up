import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    where: {
      OR: [
        { brand: { contains: 'GALAXY', mode: 'insensitive' } },
        { brand: { contains: 'IPHONE', mode: 'insensitive' } },
        { brand: { contains: 'SAMSUNG', mode: 'insensitive' } },
        { model: { contains: 'A17', mode: 'insensitive' } }
      ]
    },
    include: { category: true }
  });

  console.log('Potential Mobile Phone assets:');
  assets.forEach(a => {
    console.log(`[${a.assetCode}] Brand: ${a.brand}, Model: ${a.model}, Cat: ${a.category.accountCode}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
