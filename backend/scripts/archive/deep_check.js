import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('--- Checking RequestItem table metadata ---');
  const items = await prisma.requestItem.findMany({ take: 1 });
  if (items.length > 0) {
    const item = items[0];
    console.log('Prisma item ID:', item.id, 'Type:', typeof item.id);
    
    console.log('--- Querying via raw SQL ---');
    const raw: any[] = await prisma.$queryRaw`SELECT id, "isInStock" FROM "RequestItem" WHERE id = ${item.id}`;
    if (raw.length > 0) {
       console.log('Raw result ID:', raw[0].id, 'Type:', typeof raw[0].id);
       console.log('isInStock value:', raw[0].isInStock, 'Type:', typeof raw[0].isInStock);
    } else {
       console.log('Raw query found nothing for ID:', item.id);
       // Try without the parameter binding
       const rawDirect: any[] = await prisma.$queryRawUnsafe(`SELECT id, "isInStock" FROM "RequestItem" WHERE id = '${item.id}'`);
       console.log('Raw Unsafe result length:', rawDirect.length);
    }
  } else {
    console.log('No request items found.');
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
