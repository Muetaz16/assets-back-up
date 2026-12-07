import { PrismaClient, Role, AssetStatus } from '@prisma/client';
import fs from 'fs';
import path from 'path';

const prisma = new PrismaClient();
const BACKUP_PATH = 'backups/backup_2026-03-28_20-18-49.sql';

async function main() {
    const sqlContent = fs.readFileSync(BACKUP_PATH, 'utf8');

    // Helper to extract COPY data
    function extractCopyData(tableName: string) {
        const regex = new RegExp(`COPY public\\."${tableName}" \\(.*?\\) FROM stdin;\\n([\\s\\S]*?)\\.\\n`, 'm');
        const match = sqlContent.match(regex);
        if (!match) return [];
        return match[1].trim().split('\n').map(line => line.split('\t'));
    }

    console.log('--- RESTORING ORGANIZATIONAL STRUCTURE ---');
    
    // 1. Groups
    const groups = extractCopyData('Group');
    for (const row of groups) {
        // [id, name]
        await (prisma as any).group.upsert({
            where: { id: row[0] },
            update: {},
            create: { id: row[0], name: row[1] }
        });
    }

    // 2. Departments
    const departments = extractCopyData('Department');
    for (const row of departments) {
        // [id, name, groupId]
        await (prisma as any).department.upsert({
            where: { id: row[0] },
            update: {},
            create: { id: row[0], name: row[1], groupId: row[2] }
        });
    }

    // 3. Units
    const units = extractCopyData('Unit');
    for (const row of units) {
        // [id, name, departmentId]
        await (prisma as any).unit.upsert({
            where: { id: row[0] },
            update: {},
            create: { id: row[0], name: row[1], departmentId: row[2] }
        });
    }

    console.log('--- RESTORING USERS ---');
    const users = extractCopyData('ITUser');
    for (const row of users) {
        // [id, fullName, email, passwordHash, role, department, unit, createdAt, departmentId, groupId, unitId]
        // Handle \N as null
        const val = (v: string) => v === '\\N' ? null : v;
        
        await (prisma as any).iTUser.upsert({
            where: { email: row[2] },
            update: {},
            create: {
                id: row[0],
                fullName: row[1],
                email: row[2],
                passwordHash: row[3],
                role: row[4] as any,
                departmentId: val(row[8]),
                groupId: val(row[9]),
                unitId: val(row[10]),
                canManageUsers: row[4] === 'ADMIN'
            }
        });
    }

    console.log('--- RESTORING EMPLOYEES ---');
    const employees = extractCopyData('Employee');
    for (const row of employees) {
        // [id, fullName, department, country, employeeCode, createdAt]
        await (prisma as any).employee.upsert({
            where: { id: row[0] },
            update: {},
            create: {
                id: row[0],
                fullName: row[1],
                department: row[2],
                country: row[3],
                employeeCode: row[4]
            }
        });
    }

    console.log('--- RESTORING CATEGORIES (AND MAPPING) ---');
    const oldCategories = extractCopyData('AssetCategory');
    const categoryMap: Record<string, string> = {}; // Old Name -> New ID

    // First, find what we have now (the 12 seeded ones)
    const currentCategories = await (prisma as any).assetCategory.findMany();
    
    for (const row of oldCategories) {
        // [id, name, shortCode]
        const oldName = row[1].toLowerCase().trim();
        const existing = currentCategories.find((c: any) => c.name.toLowerCase() === oldName);
        
        if (existing) {
            categoryMap[row[0]] = existing.id;
        } else {
            // Create legacy category if not in the new 12
            const newCat = await (prisma as any).assetCategory.create({
                data: {
                    name: row[1],
                    shortCode: row[2] === '\\N' ? `LEG-${row[1].substring(0, 3).toUpperCase()}` : row[2],
                    accountCode: '9000' // Legacy/Misc
                }
            });
            categoryMap[row[0]] = newCat.id;
        }
    }

    console.log('--- RESTORING ASSETS ---');
    const assets = extractCopyData('Asset');
    for (const row of assets) {
        /*
        [id, assetCode, categoryId, brand, model, serialNumber, specs, macAddress, purchaseDate, warrantyExpiry, status, createdAt, phoneNumber]
        */
        const val = (v: string) => v === '\\N' ? null : v;
        const newCatId = categoryMap[row[2]];

        if (!newCatId) {
            console.warn(`Category not found for asset ${row[1]}, skipping.`);
            continue;
        }

        await (prisma as any).asset.upsert({
            where: { serialNumber: row[5] },
            update: {},
            create: {
                id: row[0],
                assetCode: row[1],
                categoryId: newCatId,
                brand: row[3],
                model: row[4],
                serialNumber: row[5],
                specs: val(row[6]),
                macAddress: val(row[7]),
                purchaseDate: new Date(row[8]),
                warrantyExpiry: val(row[9]) ? new Date(row[9]) : null,
                status: row[10] as any,
                phoneNumber: val(row[12])
            }
        });
    }

    console.log('--- RESTORING ASSIGNMENTS ---');
    const assignments = extractCopyData('AssetAssignment');
    for (const row of assignments) {
        /*
        [id, assetId, employeeId, assignedDate, returnDate, conditionNotes, accountable, responsible, company, department, unit, requestNo, assignedById, createdAt]
        */
        const val = (v: string) => v === '\\N' ? null : v;
        
        // Skip if either end is missing (safety check)
        const assetExists = await (prisma as any).asset.findUnique({ where: { id: row[1] } });
        const employeeExists = await (prisma as any).employee.findUnique({ where: { id: row[2] } });

        if (assetExists && employeeExists) {
            await (prisma as any).assetAssignment.upsert({
                where: { id: row[0] },
                update: {},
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

    console.log('✅ MIGRATION COMPLETED SUCCESSFULLY!');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
