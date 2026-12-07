import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        console.log('Testing prisma.office.findMany...');
        const offices = await (prisma as any).office.findMany({
            include: { 
                group: { select: { name: true } },
                _count: { select: { Employee: true, ITUser: true } }
            }
        });
        console.log('Offices count:', offices.length);
    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
