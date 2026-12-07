import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  // Use raw query to bypass model
  const results = await prisma.$queryRawUnsafe('SELECT * FROM "RequestItem" LIMIT 1');
  console.log('Raw results keys:', Object.keys(results[0]));
  console.log('Raw results isInStock:', results[0].isInStock);
}

main().catch(console.error).finally(() => prisma.$disconnect());
