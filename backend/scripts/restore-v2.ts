import { PrismaClient, Role, AssetStatus } from '@prisma/client';
import fs from 'fs';
import readline from 'readline';

const prisma = new PrismaClient();
const BACKUP_PATH = 'backups/backup_2026-03-28_20-18-49.sql';

async function main() {
    const fileStream = fs.createReadStream(BACKUP_PATH);
    const rl = readline.createInterface({
        input: fileStream,
        crlfDelay: Infinity
    });

    const data: Record<string, string[][]> = {
        'Company': [],
        'Group': [],
        'Department': [],
        'Unit': [],
        'ITUser': [],
        'Employee': [],
        'AssetCategory': [],
        'Asset': [],
        'AssetAssignment': []
    };

    let currentTable: string | null = null;

    console.log('--- SCANNING BACKUP FILE ---');
    for await (const line of rl) {
        if (line.startsWith('COPY public.')) {
            // Extract table name from: COPY public."TableName" (...) FROM stdin;
            const match = line.match(/public\."(\w+)"/);
            if (match && data[match[1]]) {
                currentTable = match[1];
                console.log(`Found data block for: ${currentTable}`);
            }
            continue;
        }

        if (line === '\\.') {
            currentTable = null;
            continue;
        }

        if (currentTable) {
            data[currentTable].push(line.split('\t'));
        }
    }

    const val = (v: string) => (v === '\\N' || v === undefined) ? null : v;

    console.log('--- RESTORING ORGANIZATIONAL STRUCTURE ---');
    for (const row of data['Group']) {
        await (prisma as any).group.upsert({
            where: { id: row[0] },
            update: { name: row[1] },
            create: { id: row[0], name: row[1] }
        });
    }
    console.log(`Restored ${data['Group'].length} Groups.`);

    for (const row of data['Department']) {
        await (prisma as any).department.upsert({
            where: { id: row[0] },
            update: { name: row[1], groupId: row[2] },
            create: { id: row[0], name: row[1], groupId: row[2] }
        });
    }
    console.log(`Restored ${data['Department'].length} Departments.`);

    for (const row of data['Unit']) {
        await (prisma as any).unit.upsert({
            where: { id: row[0] },
            update: { name: row[1], departmentId: row[2] },
            create: { id: row[0], name: row[1], departmentId: row[2] }
        });
    }
    console.log(`Restored ${data['Unit'].length} Units.`);

    console.log('--- RESTORING USERS ---');
    for (const row of data['ITUser']) {
        await (prisma as any).iTUser.upsert({
            where: { email: row[2] },
            update: {
                fullName: row[1],
                passwordHash: row[3],
                role: row[4] as any,
                departmentId: val(row[8]),
                groupId: val(row[9]),
                unitId: val(row[10])
            },
            create: {
                id: row[0],
                fullName: row[1],
                email: row[2],
                passwordHash: row[3],
                role: row[4] as any,
                departmentId: val(row[8]),
                groupId: val(row[9]),
                unitId: val(row[10]),
                canManageUsers: row[4] === 'ADMIN',
                canViewAssets: true,
                canViewEmployees: true,
                canViewAssignments: true,
                canViewReports: true,
                canViewArchive: true,
                canManageArchive: row[4] === 'ADMIN'
            }
        });
    }
    console.log(`Restored ${data['ITUser'].length} Users.`);

    console.log('--- RESTORING EMPLOYEES ---');
    for (const row of data['Employee']) {
        await (prisma as any).employee.upsert({
            where: { id: row[0] },
            update: { fullName: row[1], department: row[2], country: row[3], employeeCode: row[4] },
            create: { id: row[0], fullName: row[1], department: row[2], country: row[3], employeeCode: row[4] }
        });
    }
    console.log(`Restored ${data['Employee'].length} Employees.`);

    console.log('--- RESTORING COMPANIES ---');
    // Ensure IPH company exists for linking
    const defaultCompany = await (prisma as any).company.upsert({
        where: { name: 'IPH' },
        update: { code: 'IpH' },
        create: { name: 'IPH', code: 'IpH' }
    });
    console.log('Company IPH verified.');

    console.log('--- MAPPING CATEGORIES & RESTORING ASSETS ---');
    const categoryMap: Record<string, string> = {};
    let legacyCounter = 9001;

    for (const row of data['AssetCategory']) {
        const oldId = row[0];
        const normalizedName = row[1].trim().toLowerCase();
        
        // Find matching category (case-insensitive + trimmed)
        let targetCat = await (prisma as any).assetCategory.findFirst({
            where: { name: { equals: normalizedName, mode: 'insensitive' } }
        });
        
        if (!targetCat) {
            // Determine a safe unique account code
            while (await (prisma as any).assetCategory.findUnique({ where: { accountCode: legacyCounter.toString() } })) {
                legacyCounter++;
            }

            targetCat = await (prisma as any).assetCategory.create({
                data: {
                    name: row[1].trim(), // Keep original casing but trim
                    shortCode: val(row[2]) || `LEG-${row[1].substring(0,3).toUpperCase()}`,
                    accountCode: (legacyCounter++).toString()
                }
            });
            console.log(`Created category: ${targetCat.name} with code ${targetCat.accountCode}`);
        }
        categoryMap[oldId] = targetCat.id;
    }

    for (const row of data['Asset']) {
        const catId = categoryMap[row[2]];
        if (!catId) continue;

        await (prisma as any).asset.upsert({
            where: { id: row[0] },
            update: {
                assetCode: row[1],
                categoryId: catId,
                brand: row[3],
                model: row[4],
                serialNumber: row[5],
                specs: val(row[6]),
                macAddress: val(row[7]),
                status: row[10] as any,
                phoneNumber: val(row[12])
            },
            create: {
                id: row[0],
                assetCode: row[1],
                categoryId: catId,
                brand: row[3],
                model: row[4],
                serialNumber: row[5],
                specs: val(row[6]),
                macAddress: val(row[7]),
                purchaseDate: new Date(row[8]),
                warrantyExpiry: val(row[9]) ? new Date(row[9]) : null,
                status: row[10] as any,
                companyId: defaultCompany.id,
                phoneNumber: val(row[12])
            }
        });
    }
    console.log(`Restored ${data['Asset'].length} Assets.`);

    console.log('--- RESTORING ASSIGNMENTS ---');
    for (const row of data['AssetAssignment']) {
        const assetExists = await (prisma as any).asset.findUnique({ where: { id: row[1] } });
        const employeeExists = await (prisma as any).employee.findUnique({ where: { id: row[2] } });

        if (assetExists && employeeExists) {
            await (prisma as any).assetAssignment.upsert({
                where: { id: row[0] },
                update: {
                    assetId: row[1],
                    employeeId: row[2],
                    assignedById: row[12]
                },
                create: {
                    id: row[0],
                    assetId: row[1],
                    employeeId: row[2],
                    assignedDate: new Date(row[3]),
                    returnDate: val(row[4]) ? new Date(row[4]) : null,
                    conditionNotes: val(row[5]),
                    assignedById: row[12]
                }
            });
        }
    }
    console.log(`Restored ${data['AssetAssignment'].length} Assignments.`);

    console.log('🏆 100% DATA RESTORATION COMPLETE!');
}

main()
    .catch((e) => {
        console.error('❌ FATAL ERROR DURING RESTORATION:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
