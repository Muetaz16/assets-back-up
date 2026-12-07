const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const columns = [
    'canViewAssets',
    'canViewEmployees',
    'canViewAssignments',
    'canViewReports',
    'canApproveAsDeptHead',
    'canApproveAsOOSD',
    'canApproveAsAssetManager',
    'canManageUsers'
  ];

  for (const column of columns) {
    try {
      console.log(`Adding column ${column}...`);
      await prisma.$executeRawUnsafe(`ALTER TABLE "ITUser" ADD COLUMN IF NOT EXISTS "${column}" BOOLEAN DEFAULT FALSE`);
    } catch (err) {
      console.error(`Failed to add ${column}:`, err.message);
    }
  }

  // Set default TRUE for ADMIN to avoid lockout
  try {
    await prisma.$executeRawUnsafe(`UPDATE "ITUser" SET "canManageUsers" = TRUE WHERE role = 'ADMIN'`);
    await prisma.$executeRawUnsafe(`UPDATE "ITUser" SET "canViewAssets" = TRUE, "canViewEmployees" = TRUE, "canViewAssignments" = TRUE, "canViewReports" = TRUE WHERE role IN ('ADMIN', 'ASSET_MANAGER', 'HEAD_DIRECTOR')`);
    await prisma.$executeRawUnsafe(`UPDATE "ITUser" SET "canApproveAsAssetManager" = TRUE WHERE role = 'ASSET_MANAGER'`);
    await prisma.$executeRawUnsafe(`UPDATE "ITUser" SET "canApproveAsOOSD" = TRUE WHERE role = 'OOSD'`);
    await prisma.$executeRawUnsafe(`UPDATE "ITUser" SET "canApproveAsDeptHead" = TRUE WHERE role = 'DEPT_HEAD'`);
  } catch (err) {
    console.error('Failed to set default permissions:', err.message);
  }

  console.log("Database columns added and default permissions set successfully");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
