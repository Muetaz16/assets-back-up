import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function run() {
    try {
        await prisma.$executeRawUnsafe('ALTER TABLE "ITUser" ADD COLUMN "canManageOrganization" BOOLEAN DEFAULT false');
        console.log('Column added successfully');
    } catch (e: any) {
        console.log('Column might already exist or error:', e.message);
    } finally {
        await prisma.$disconnect();
    }
}
run();
