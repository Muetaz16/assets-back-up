import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding specific Offices (Groups)...');
  
  // Instead of deleting, we rename IPH or just ensure it doesn't have a shortCode
  // so it doesn't appear as a choice or doesn't impact the code.
  await prisma.group.updateMany({
    where: { name: 'IPH' },
    data: { name: 'General/Central Office', shortCode: null }
  });

  const offices = [
    { name: 'Audit Compliance and Monitoring Office', shortCode: 'ACMO' },
    { name: 'Board of Directors', shortCode: 'BOD' },
    { name: 'Business Development Committee', shortCode: 'BDC' },
    { name: 'General Management Office', shortCode: 'GMO' },
    { name: 'General Manager', shortCode: 'GM' },
    { name: 'Legal and Compliance Office', shortCode: 'LCO' },
  ];

  for (const office of offices) {
    await prisma.group.upsert({
      where: { name: office.name },
      update: { shortCode: office.shortCode },
      create: office,
    });
  }

  console.log('Office Refinement Seed completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
