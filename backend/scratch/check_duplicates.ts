import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    select: {
      id: true,
      assetCode: true,
      serialNumber: true,
      brand: true,
      model: true
    }
  });

  const codeCounts = new Map();
  assets.forEach(a => {
    const code = a.assetCode;
    if (!codeCounts.has(code)) {
      codeCounts.set(code, []);
    }
    codeCounts.get(code).push(a);
  });

  console.log('--- Duplicate Asset Codes ---');
  let found = false;
  for (const [code, list] of codeCounts.entries()) {
    if (list.length > 1) {
      found = true;
      console.log(`Code: "${code}" (Count: ${list.length})`);
      list.forEach(a => {
        console.log(`  - ID: ${a.id}, S/N: ${a.serialNumber}, Brand: ${a.brand}, Model: ${a.model}`);
      });
    }
  }
  if (!found) console.log('No duplicates found in memory scan.');
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
