import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const companies = await prisma.company.findMany();
  console.log('--- Companies ---');
  companies.forEach(c => {
    console.log(`ID: ${c.id}, Name: "${c.name}", Code: "${c.code}"`);
  });
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
