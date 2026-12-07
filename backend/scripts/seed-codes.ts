import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding codes...');

  // Update Groups (formerly Companies)
  await (prisma as any).group.upsert({
    where: { name: 'IPH' },
    update: { shortCode: 'IpH' },
    create: { name: 'IPH', shortCode: 'IpH' }
  });

  const categories = [
    { accountCode: '1111', name: 'Land', nameAr: 'الأراضي' },
    { accountCode: '1112', name: 'Buildings', nameAr: 'المباني' },
    { accountCode: '1113', name: 'Machinery and Equipment', nameAr: 'الآلات والمعدات' },
    { accountCode: '1114', name: 'Transportation', nameAr: 'وسائل النقل والانتقال' },
    { accountCode: '1115', name: 'Computers and Accessories', nameAr: 'أجهزة حاسوب وملحقاته' },
    { accountCode: '1116', name: 'Furniture', nameAr: 'أثاث' },
    { accountCode: '1117', name: 'Store/Security Fixings', nameAr: 'تجهيزات مخازن وأمن وسلامة' },
    { accountCode: '1118', name: 'Kitchen Tools', nameAr: 'معدات وأدوات المطبخ' },
    { accountCode: '1119', name: 'Generators', nameAr: 'مولدات كهربائية' },
    { accountCode: '11120', name: 'Air Conditioners', nameAr: 'مكيفات' },
    { accountCode: '11121', name: 'Miscellaneous', nameAr: 'متنوعة' },
    { accountCode: '11122', name: 'Electrical and Electronic', nameAr: 'أجهزة كهربائية وإلكترونية' },
  ];

  for (const cat of categories) {
    // Try to find by name (English or Arabic depending on what's in DB)
    // For now, I'll just create them with the English names and update if exists.
    await (prisma as any).assetCategory.upsert({
      where: { name: cat.name },
      update: { accountCode: cat.accountCode, nameAr: cat.nameAr },
      create: { name: cat.name, accountCode: cat.accountCode, nameAr: cat.nameAr }
    });
  }

  console.log('Seeding completed.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
