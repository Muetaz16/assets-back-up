import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    take: 10,
    include: { category: true }
  });
  console.log(JSON.stringify(assets, (key, value) => 
    key === 'purchaseDate' || key === 'warrantyExpiry' || key === 'createdAt' ? value : value
  , 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
