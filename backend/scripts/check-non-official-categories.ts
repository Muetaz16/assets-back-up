import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

const OFFICIAL_CODES = ['1111', '1112', '1113', '1114', '1115', '1116', '1117', '1118', '1119', '11120', '11121', '11122'];

async function main() {
  const categories = await prisma.assetCategory.findMany({
    where: {
      NOT: {
        accountCode: { in: OFFICIAL_CODES }
      }
    },
    include: { _count: { select: { assets: true } } }
  });

  console.log('Categories NOT in official list:');
  console.log(JSON.stringify(categories, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
