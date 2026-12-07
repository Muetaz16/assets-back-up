import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const items = await prisma.requestItem.findMany();
  console.log('Total items:', items.length);
  console.log('Items with isInStock:', items.filter(i => i.isInStock !== null).length);
  if (items.length > 0) {
    console.log('Sample item fields:', Object.keys(items[0]));
    console.log('Sample item data:', JSON.stringify(items[0], null, 2));
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
