import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const cols: any[] = await prisma.$queryRaw`
    SELECT column_name, data_type 
    FROM information_schema.columns 
    WHERE table_name = 'RequestItem'
  `;
  console.log('Columns in RequestItem:');
  cols.forEach(c => console.log(`- ${c.column_name} (${c.data_type})`));
}

main().catch(console.error).finally(() => prisma.$disconnect());
