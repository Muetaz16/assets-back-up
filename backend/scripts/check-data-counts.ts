import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  const assetCount = await prisma.asset.count();
  const categoryCount = await prisma.assetCategory.count();
  const employeeCount = await prisma.employee.count();
  const assignmentCount = await prisma.assetAssignment.count();
  
  console.log({
    assetCount,
    categoryCount,
    employeeCount,
    assignmentCount
  });

  const categories = await prisma.assetCategory.findMany({
    include: { _count: { select: { assets: true } } }
  });
  console.log('Categories and asset counts:');
  categories.forEach(c => {
    console.log(`[${c.accountCode}] ${c.name}: ${c._count.assets} assets`);
  });
}

main().catch(console.error).finally(() => prisma.$disconnect());
