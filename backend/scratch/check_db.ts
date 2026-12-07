import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        console.log('Checking database connection...');
        await prisma.$connect();
        
        console.log('Checking ITUser columns...');
        const columns: any[] = await prisma.$queryRaw`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'ITUser'
        `;
        console.log('Columns:', columns.map(c => c.column_name).sort());

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
