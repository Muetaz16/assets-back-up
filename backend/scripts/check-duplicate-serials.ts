import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany();
  const serials = new Map<string, string[]>();

  for (const asset of assets) {
    const s = asset.serialNumber;
    if (!serials.has(s)) serials.set(s, []);
    serials.get(s)!.push(asset.assetCode);
  }

  console.log('Duplicate Serial Numbers:');
  let found = false;
  for (const [s, codes] of serials.entries()) {
    if (codes.length > 1) {
      console.log(`Serial ${s}: Used by [${codes.join(', ')}]`);
      found = true;
    }
  }
  if (!found) console.log('None found.');
}

main().catch(console.error).finally(() => prisma.$disconnect());
