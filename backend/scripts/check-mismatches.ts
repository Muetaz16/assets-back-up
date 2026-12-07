import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    include: { category: true }
  });

  const mismatches = assets.filter(a => {
    const codePart = a.assetCode.split(' - ')[1];
    return codePart !== a.category.accountCode;
  });

  console.log(`Found ${mismatches.length} assets with code mismatches.`);
  if (mismatches.length > 0) {
    console.log('Sample mismatches:');
    mismatches.slice(0, 5).forEach(m => {
      console.log(`Asset: ${m.assetCode}, Category Code: ${m.category.accountCode}`);
    });
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
