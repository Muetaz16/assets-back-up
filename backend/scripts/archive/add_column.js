import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$executeRawUnsafe('ALTER TABLE "RequestItem" ADD COLUMN "isInStock" BOOLEAN DEFAULT NULL');
    console.log('Column "isInStock" added successfully!');
  } catch (err) {
    console.error('Failed to add column (it might already exist):', err.message);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
