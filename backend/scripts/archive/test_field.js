import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const item = await prisma.requestItem.findFirst();
  console.log('Item ID:', item.id);
  console.log('isInStock type:', typeof item.isInStock);
  console.log('isInStock value:', item.isInStock);
}

main().catch(console.error).finally(() => prisma.$disconnect());
