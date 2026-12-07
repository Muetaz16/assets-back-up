import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
    try {
        console.log('Testing StoreItem query...');
        const count = await prisma.storeItem.count();
        console.log('StoreItem count:', count);
        
        const items = await prisma.storeItem.findMany({
            include: { category: true },
            take: 10
        });
        console.log('StoreItems found:', items.length);
    } catch (error) {
        console.error('Query failed:', error);
    } finally {
        await prisma.$disconnect();
    }
}

main();
