import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();
const backupPath = path.resolve('..', 'backups', 'temp_20260314-142940', 'db_backup.sql');

async function main() {
    console.log('--- Starting Selective Data Restore ---');
    if (!fs.existsSync(backupPath)) {
        console.error('Backup file not found at:', backupPath);
        return;
    }

    const content = fs.readFileSync(backupPath, 'utf8');
    const lines = content.split('\n');
    console.log(`Found ${lines.length} lines in backup file.`);

    let currentTable = '';
    let dataStarted = false;
    const counts = { categories: 0, assets: 0, employees: 0, assignments: 0 };

    // Get the first available admin or staff user to assign as "assignedBy"
    const firstUser = await prisma.iTUser.findFirst();
    if (!firstUser) {
        throw new Error('No user found in the new database. Please seed an admin first.');
    }
    console.log(`Using user ${firstUser.email} (${firstUser.id}) for legacy associations.`);

    for (const line of lines) {
        const trimmed = line.trim();
        
        if (line.startsWith('COPY public."AssetCategory"')) {
            currentTable = 'AssetCategory';
            dataStarted = true;
            console.log('Switching to AssetCategory...');
            continue;
        } else if (line.startsWith('COPY public."Asset"')) {
            currentTable = 'Asset';
            dataStarted = true;
            console.log('Switching to Asset...');
            continue;
        } else if (line.startsWith('COPY public."Employee"')) {
            currentTable = 'Employee';
            dataStarted = true;
            console.log('Switching to Employee...');
            continue;
        } else if (line.startsWith('COPY public."AssetAssignment"')) {
            currentTable = 'AssetAssignment';
            dataStarted = true;
            console.log('Switching to AssetAssignment...');
            continue;
        }

        if (dataStarted) {
            if (trimmed === '\\.') {
                dataStarted = false;
                currentTable = '';
                continue;
            }

            const parts = line.split('\t');
            if (parts.length < 2) continue;

            try {
                if (currentTable === 'AssetCategory') {
                    await prisma.assetCategory.upsert({
                        where: { id: parts[0] },
                        update: {},
                        create: {
                            id: parts[0],
                            name: parts[1],
                            shortCode: parts[2] === '\\N' ? null : parts[2],
                        }
                    });
                    counts.categories++;
                } else if (currentTable === 'Asset') {
                    await prisma.asset.upsert({
                        where: { id: parts[0] },
                        update: {},
                        create: {
                            id: parts[0],
                            assetCode: parts[1],
                            categoryId: parts[2],
                            brand: parts[3],
                            model: parts[4],
                            serialNumber: parts[5],
                            specs: parts[6] === '\\N' ? null : parts[6].replace(/\\n/g, '\n'),
                            macAddress: parts[7] === '\\N' ? null : parts[7],
                            purchaseDate: new Date(parts[8]),
                            warrantyExpiry: parts[9] === '\\N' ? null : new Date(parts[9]),
                            status: parts[10] as any,
                            createdAt: new Date(parts[11]),
                        }
                    });
                    counts.assets++;
                } else if (currentTable === 'Employee') {
                    await prisma.employee.upsert({
                        where: { id: parts[0] },
                        update: {},
                        create: {
                            id: parts[0],
                            fullName: parts[1],
                            department: parts[2],
                            country: parts[3],
                            employeeCode: parts[4],
                            createdAt: new Date(parts[5]),
                        }
                    });
                    counts.employees++;
                } else if (currentTable === 'AssetAssignment') {
                    await prisma.assetAssignment.upsert({
                        where: { id: parts[0] },
                        update: {},
                        create: {
                            id: parts[0],
                            assetId: parts[1],
                            employeeId: parts[2],
                            assignedDate: new Date(parts[3]),
                            returnDate: parts[4] === '\\N' ? null : new Date(parts[4]),
                            conditionNotes: parts[5] === '\\N' ? null : parts[5],
                            accountable: parts[6] === '\\N' ? null : parts[6],
                            responsible: parts[7] === '\\N' ? null : parts[7],
                            department: parts[9] === '\\N' ? null : parts[9],
                            unit: parts[10] === '\\N' ? null : parts[10],
                            requestNo: parts[11] === '\\N' ? null : parts[11],
                            assignedById: firstUser.id,
                            createdAt: new Date(parts[13]),
                        }
                    });
                    counts.assignments++;
                }
            } catch (err) {
                console.error(`Error restoring row in ${currentTable}:`, err);
            }
        }
    }

    console.log('--- Selective Data Restore Complete ---');
    console.log(`Categories: ${counts.categories}`);
    console.log(`Assets: ${counts.assets}`);
    console.log(`Employees: ${counts.employees}`);
    console.log(`Assignments: ${counts.assignments}`);
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
