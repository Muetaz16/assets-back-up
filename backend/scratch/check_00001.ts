import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    where: {
      assetCode: {
        contains: '00001'
      }
    },
    select: {
      id: true,
      assetCode: true,
      serialNumber: true,
      brand: true,
      model: true
    }
  });

  console.log('--- Assets with "00001" ---');
  assets.forEach(a => {
    console.log(`ID: ${a.id}, Code: "${a.assetCode}", S/N: ${a.serialNumber}, Brand: ${a.brand}, Model: ${a.model}`);
  });
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
