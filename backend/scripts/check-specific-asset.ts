import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const asset = await prisma.asset.findUnique({
    where: { id: '0e0c0412-b3a5-486e-9b12-6998d520f335' },
    include: { category: true }
  });
  console.log(JSON.stringify(asset, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
