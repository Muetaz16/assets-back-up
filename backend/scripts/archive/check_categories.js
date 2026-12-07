import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const categories = await prisma.assetCategory.findMany();
  console.log('Existing Categories:');
  categories.forEach(c => {
    console.log(`Name: ${c.name}, ShortCode: ${c.shortCode}`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
