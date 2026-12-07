import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        console.log('Checking database connection...');
        await prisma.$connect();
        
        console.log('Checking Role enum values...');
        const roles: any[] = await prisma.$queryRaw`
            SELECT enumlabel 
            FROM pg_enum 
            JOIN pg_type ON pg_type.oid = pg_enum.enumtypid 
            WHERE typname = 'Role'
        `;
        console.log('Role values:', roles.map(r => r.enumlabel));

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
