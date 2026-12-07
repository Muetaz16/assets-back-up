import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('--- Checking RequestItem table directly ---');
  try {
    // 1. Get column names
    const cols: any[] = await prisma.$queryRawUnsafe(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'RequestItem'
    `);
    console.log('Columns:', cols.map(c => `${c.column_name}(${c.data_type})`).join(', '));

    // 2. Get first 5 rows
    const rows: any[] = await prisma.$queryRawUnsafe('SELECT * FROM "RequestItem" LIMIT 5');
    console.log('Sample Rows:', JSON.stringify(rows, null, 2));

  } catch (err) {
    console.error('SQL Error:', err.message);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
