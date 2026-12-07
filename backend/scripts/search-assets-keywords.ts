import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    include: { category: true }
  });

  const keywords = ['toyota', 'hyundai', 'kia', 'ford', 'car', 'vehicle', 'سيارة', 'مركبة', 'building', 'land', 'أرض', 'مبنى', 'table', 'chair', 'desk', 'طاولة', 'كرسي', 'مكتب', 'ac', 'air conditioner', 'مكيف', 'generator', 'مولد', 'ups', 'tv'];

  for (const asset of assets) {
    const text = (asset.brand + ' ' + asset.model + ' ' + (asset.specs || '')).toLowerCase();
    for (const kw of keywords) {
      if (text.includes(kw)) {
        console.log(`Found keyword "${kw}" in Asset ${asset.assetCode} (${asset.brand} ${asset.model}) [Cat: ${asset.category.accountCode}]`);
      }
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
