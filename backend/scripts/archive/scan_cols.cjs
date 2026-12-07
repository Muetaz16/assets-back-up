import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
dotenv.config();

const prisma = new PrismaClient();

async function main() {
  console.log('--- Scanning columns in RequestItem ---');
  try {
    const cols: any[] = await prisma.$queryRaw`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'RequestItem'
    `;
    console.log('Columns found:', cols.length);
    cols.forEach(c => console.log(`- ${c.column_name} (${c.data_type})`));
  } catch (err) {
    console.error('Error scanning columns:', err.message);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
