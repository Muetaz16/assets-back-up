import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function reset() {
  console.log('--- Starting Database Reset ---');
  
  // Get all table names from the current schema
  const tablenames = await prisma.$queryRaw`
    SELECT tablename FROM pg_tables WHERE schemaname='public'
  `;

  for (const { tablename } of tablenames as any[]) {
    if (tablename !== '_prisma_migrations') {
      console.log(`Clearing ${tablename}...`);
      try {
        await prisma.$executeRawUnsafe(`TRUNCATE TABLE "${tablename}" CASCADE;`);
      } catch (e) {
        console.log(`Could not truncate ${tablename}, skipping.`);
      }
    }
  }

  console.log('--- Creating Default Admin User ---');
  const passwordHash = await bcrypt.hash('admin123', 10);
  
  await prisma.iTUser.create({
    data: {
      fullName: 'System Admin',
      email: 'admin@system.com',
      passwordHash,
      role: 'ADMIN',
      canViewAssets: true,
      canViewEmployees: true,
      canViewAssignments: true,
      canViewReports: true,
      canManageUsers: true,
      canEditAssets: true,
      canEditEmployees: true,
      canEditAssignments: true,
      canViewArchive: true,
      canManageArchive: true,
      canEditArchive: true,
      canViewStore: true,
      canManageStore: true,
      canViewVehicles: true,
      canEditVehicles: true,
      canManageOrganization: true
    }
  });

  console.log('--- Reset Complete ---');
  console.log('New Admin Credentials:');
  console.log('Email: admin@system.com');
  console.log('Password: admin123');
}

reset()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());
