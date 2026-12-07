import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const unitUpdates = [
    { name: 'Logistics and Corporate Services Unit', code: 'LCSU' },
    { name: 'Asset Management Unit', code: 'AMU' },
    { name: 'Administrative Office Services Unit', code: 'ASU' },
    { name: 'Maintenance and Utility Unit', code: 'MUU' },
    { name: 'Document Control Unit', code: 'DCU' },
    { name: 'Hiring and Onboarding Unit', code: 'HOU' },
    { name: 'Employee Management Unit', code: 'EMU' },
    { name: 'Attendance and Payroll Unit', code: 'APU' },
    { name: 'HR Corporate Compliance Unit', code: 'HRCC' },
    { name: 'IT and Systems Enablement Unit', code: 'ITU' },
    { name: 'Marketing and Media Unit', code: 'MMU' },
    { name: 'Process Excellence and Standardization Unit', code: 'PSU' },
    { name: 'Treasury and Cash Management Unit', code: 'TCU' },
    { name: 'Accounting and Recordkeeping Unit', code: 'ARU' },
    { name: 'Asset Control Unit', code: 'ACU' }
];

async function main() {
    console.log('--- Starting Unit Code Updates ---');
    
    for (const update of unitUpdates) {
        const result = await prisma.unit.updateMany({
            where: { name: update.name },
            data: { shortCode: update.code }
        });
        
        if (result.count > 0) {
            console.log(`Updated ${update.name} with code ${update.code}`);
        } else {
            console.log(`No match found for ${update.name}`);
        }
    }
    
    console.log('--- Finished Unit Code Updates ---');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
