import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    select: {
      id: true,
      assetCode: true,
      companyId: true
    }
  });

  console.log('--- Assets Stats ---');
  assets.forEach(a => {
    console.log(`ID: ${a.id}, Code: "${a.assetCode}", CompanyID: ${a.companyId}`);
  });
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
