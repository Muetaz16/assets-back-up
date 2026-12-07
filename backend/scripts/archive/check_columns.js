import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const columns = await prisma.$queryRawUnsafe("SELECT column_name FROM information_schema.columns WHERE table_name = 'RequestItem'");
  console.log('Columns in RequestItem:', columns.map(c => c.column_name).join(', '));
}

main().catch(console.error).finally(() => prisma.$disconnect());
