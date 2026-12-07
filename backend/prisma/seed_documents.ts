import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding Document Types...');
  const docTypes = [
    { name: 'Agreement', shortCode: 'AGR' },
    { name: 'Contracts', shortCode: 'CON' },
    { name: 'Correspondences (Memos, Letter)', shortCode: 'COR' },
    { name: 'Document Flow', shortCode: 'DF' },
    { name: 'Form', shortCode: 'FRM' },
    { name: 'Manual', shortCode: 'MNL' },
    { name: 'Minutes of the Meeting', shortCode: 'MOM' },
    { name: 'Notice', shortCode: 'NTC' },
    { name: 'Policy', shortCode: 'POL' },
    { name: 'Procedure', shortCode: 'PRC' },
    { name: 'Report', shortCode: 'RPT' },
    { name: 'Standard Operating Procedure', shortCode: 'SOP' },
    { name: 'Supporting document', shortCode: 'SUP' },
    { name: 'Work Flow', shortCode: 'WF' },
  ];

  for (const type of docTypes) {
    await prisma.documentType.upsert({
      where: { shortCode: type.shortCode },
      update: { name: type.name },
      create: type,
    });
  }

  console.log('Updating Department short codes...');
  const depts = [
    { name: 'Human Resources Department', shortCode: 'HRD' },
    { name: 'Business Development and Strategy Department', shortCode: 'BDSD' },
    { name: 'Finance and Treasury Department', shortCode: 'FTD' },
    { name: 'Operation Support Services Department', shortCode: 'OSSD' },
  ];

  for (const dept of depts) {
    await prisma.department.updateMany({
      where: { name: { contains: dept.name, mode: 'insensitive' } },
      data: { shortCode: dept.shortCode },
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
