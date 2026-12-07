import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const requests = await prisma.assetRequest.findMany({ include: { items: true } });
  
  for (const req of requests) {
    const seen = new Set();
    const duplicates = [];
    
    // Sort items by creation date (if exists) or just keep the first ones
    for (const item of req.items) {
      const key = `${item.itemDescription}_${item.unit}_${item.requestedQty}`;
      if (seen.has(key)) {
        duplicates.push(item.id);
      } else {
        seen.add(key);
      }
    }
    
    if (duplicates.length > 0) {
      console.log(`Request ${req.requestNumber}: Removing ${duplicates.length} duplicates`);
      await prisma.requestItem.deleteMany({
        where: { id: { in: duplicates } }
      });
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
