import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assets = await prisma.asset.findMany({
    include: { category: true }
  });

  const keywords: Record<string, string[]> = {
    '11120': ['ac', 'air conditioner', 'مكيف'],
    '11122': ['tv', 'television', 'تلفزيون', 'كهربائية', 'electronic', 'ups'],
    '1111': ['land', 'أرض'],
    '1112': ['building', 'مبنى'],
    '1113': ['machine', 'معدات', 'آلة'],
    '1114': ['car', 'vehicle', 'سيارة', 'نقل'],
    '1117': ['security', 'أمن', 'سلامة', 'مخزن'],
    '1118': ['kitchen', 'مطبخ'],
    '1119': ['generator', 'مولد']
  };

  for (const asset of assets) {
    const text = (asset.brand + ' ' + asset.model + ' ' + (asset.specs || '')).toLowerCase();
    for (const [code, terms] of Object.entries(keywords)) {
      if (terms.some(t => text.includes(t))) {
        if (asset.category.accountCode !== code) {
          console.log(`Potential mismatch: Asset ${asset.assetCode} (${asset.brand} ${asset.model}) is in ${asset.category.accountCode} but might belong to ${code}`);
        }
      }
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
