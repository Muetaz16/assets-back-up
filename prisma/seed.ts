import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

dotenv.config({ path: '../backend/.env' });

const prisma = new PrismaClient();

async function main() {
    const passwordHash = await bcrypt.hash('admin123', 10);

    // 1. Create Default Admin
    await prisma.iTUser.upsert({
        where: { email: 'admin@iph.com' },
        update: { passwordHash },   // always sync the password
        create: {
            email: 'admin@iph.com',
            fullName: 'IT Administrator',
            passwordHash,
            role: Role.ADMIN,
        },
    });


    // 2. Create Default Categories
    const categories = [
        { name: 'Laptop', shortCode: 'LP' },
        { name: 'PC', shortCode: 'PC' },
        { name: 'Monitor', shortCode: 'MT' },
        { name: 'Printer', shortCode: 'PR' },
        { name: 'Keyboard', shortCode: 'KB' },
        { name: 'Mouse', shortCode: 'MS' },
        { name: 'Headset', shortCode: 'HS' },
        { name: 'Phone', shortCode: 'PH' },
        { name: 'Tablet', shortCode: 'TB' },
        { name: 'Server', shortCode: 'SV' },
        { name: 'Networking', shortCode: 'NW' },
    ];

    for (const cat of categories) {
        await prisma.assetCategory.upsert({
            where: { name: cat.name },
            update: { shortCode: cat.shortCode },
            create: { 
                name: cat.name,
                shortCode: cat.shortCode
            },
        });
    }


    console.log('Seed completed successfully!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
