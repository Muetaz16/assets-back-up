import prisma from './utils/prisma.js';

async function main() {
  console.log('Seeding initial document types...');

  const types = [
    { name: 'Policy', shortCode: 'POL' },
    { name: 'Procedure', shortCode: 'PRC' },
    { name: 'Manual', shortCode: 'MAN' },
    { name: 'Work Instruction', shortCode: 'WIN' },
    { name: 'Form', shortCode: 'FRM' },
    { name: 'Report', shortCode: 'REP' },
    { name: 'Contract', shortCode: 'CON' },
    { name: 'Specification', shortCode: 'SPC' },
  ];

  for (const type of types) {
    await prisma.documentType.upsert({
      where: { shortCode: type.shortCode },
      update: { name: type.name },
      create: { name: type.name, shortCode: type.shortCode },
    });
  }

  console.log('Document types seeded successfully.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
