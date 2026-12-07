import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const categories = await prisma.assetCategory.findMany();
  console.log('CATEGORIES:');
  console.log(JSON.stringify(categories, null, 2));

  const companies = await prisma.company.findMany();
  console.log('COMPANIES:');
  console.log(JSON.stringify(companies, null, 2));
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
