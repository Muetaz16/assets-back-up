import prisma from './utils/prisma.js';

async function check() {
    try {
        await prisma.$connect();
        console.log('Database connected successfully');
        const users = await prisma.iTUser.count();
        console.log(`User count: ${users}`);
        process.exit(0);
    } catch (err) {
        console.error('Database connection failed:', err);
        process.exit(1);
    }
}

check();
