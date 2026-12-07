import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('admin123', 10);
  
  // Use the correct field names from schema.prisma
  const admin = await (prisma as any).iTUser.upsert({
    where: { email: 'admin@iph.com' },
    update: {},
    create: {
      fullName: 'System Admin',
      email: 'admin@iph.com',
      passwordHash: hashedPassword,
      role: Role.ADMIN,
      canManageUsers: true,
      canEditAssets: true,
      canEditEmployees: true,
      canEditAssignments: true,
      canViewReports: true
    },
  });

  console.log('Admin user restored:', admin.email);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
