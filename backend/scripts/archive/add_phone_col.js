import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$executeRawUnsafe('ALTER TABLE "ITUser" ADD COLUMN "phoneNumber" TEXT');
    console.log('Column "phoneNumber" added successfully to ITUser table!');
  } catch (err) {
    console.error('Failed to add column (it might already exist):', err.message);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
