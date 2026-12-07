import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BACKUP_PATH = path.join(__dirname, '..', 'backups', '2026-04-28', 'it_asset_tracking_utf8_nobom.sql');

// CP437 Reverse Map for fixing mojibake
const CP437_REVERSE: Record<string, number> = {};
const cp437_chars = [
    '\u00C7', '\u00FC', '\u00E9', '\u00E2', '\u00E4', '\u00E0', '\u00E5', '\u00E7', '\u00EA', '\u00EB', '\u00E8', '\u00EF', '\u00EE', '\u00EC', '\u00C4', '\u00C5',
    '\u00C9', '\u00E6', '\u00C6', '\u00F4', '\u00F6', '\u00F2', '\u00FB', '\u00F9', '\u00FF', '\u00D6', '\u00DC', '\u00A2', '\u00A3', '\u00A5', '\u20A7', '\u0192',
    '\u00E1', '\u00ED', '\u00F3', '\u00FA', '\u00F1', '\u00D1', '\u00AA', '\u00BA', '\u00BF', '\u2310', '\u00AC', '\u00BD', '\u00BC', '\u00A1', '\u00AB', '\u00BB',
    '\u2591', '\u2592', '\u2593', '\u2502', '\u2524', '\u2561', '\u2562', '\u2556', '\u2555', '\u2563', '\u2551', '\u2557', '\u255D', '\u255C', '\u255B', '\u2510',
    '\u2514', '\u2534', '\u252C', '\u251C', '\u2500', '\u253C', '\u255E', '\u255F', '\u255A', '\u2554', '\u2569', '\u2566', '\u2560', '\u2550', '\u256C', '\u2567',
    '\u2568', '\u2564', '\u2565', '\u2559', '\u2558', '\u2552', '\u2553', '\u256B', '\u256A', '\u2518', '\u250C', '\u2588', '\u2584', '\u258C', '\u2590', '\u2580',
    '\u03B1', '\u00DF', '\u0393', '\u03C0', '\u03A3', '\u03C3', '\u00B5', '\u03C4', '\u03A6', '\u0398', '\u03A9', '\u03B4', '\u221E', '\u03C6', '\u03B5', '\u2229',
    '\u2261', '\u00B1', '\u2265', '\u2264', '\u2320', '\u2321', '\u00F7', '\u2248', '\u00B0', '\u2219', '\u00B7', '\u221A', '\u207F', '\u00B2', '\u25A0', '\u00A0'
];
for (let i = 0; i < cp437_chars.length; i++) { CP437_REVERSE[cp437_chars[i]] = 0x80 + i; }

function fixMojibake(text: string): string {
    if (!text || text === '\\N') return '';
    const bytes: number[] = [];
    let hasMojibake = false;
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        if (CP437_REVERSE[char] !== undefined) {
            bytes.push(CP437_REVERSE[char]);
            hasMojibake = true;
        } else if (text.charCodeAt(i) < 128) {
            bytes.push(text.charCodeAt(i));
        } else {
            bytes.push(text.charCodeAt(i) & 0xFF);
        }
    }
    if (!hasMojibake) return text;
    try {
        return Buffer.from(bytes).toString('utf8');
    } catch (e) {
        return text;
    }
}

async function main() {
    console.log(`--- RESTORING WITH FULL MOJIBAKE FIX: ${BACKUP_PATH} ---`);

    if (!fs.existsSync(BACKUP_PATH)) {
        console.error('Backup file not found!');
        return;
    }

    const content = fs.readFileSync(BACKUP_PATH, 'utf8');
    const lines = content.split(/\r?\n/);

    // 1. Restore Employees
    console.log('Restoring Employees...');
    const employees = extractData(lines, 'Employee');
    for (const row of employees) {
        let [id, fullName, email, employeeCode, role, department, country] = row;
        if (!id || id === '\\.') continue;
        await prisma.employee.upsert({
            where: { id },
            update: { fullName, email, department, country, employeeCode },
            create: { id, fullName, email, department, country, employeeCode }
        });
    }

    // 2. Restore StoreOrders
    console.log('Restoring StoreOrders...');
    const orders = extractData(lines, 'StoreOrder');
    for (const row of orders) {
        let [id, orderCode, notes, supplyDate, createdAt] = row;
        if (!id || id === '\\.') continue;
        await prisma.storeOrder.upsert({
            where: { id },
            update: { orderCode, notes: fixMojibake(notes), supplyDate: new Date(supplyDate) },
            create: { id, orderCode, notes: fixMojibake(notes), supplyDate: new Date(supplyDate), createdAt: new Date(createdAt) }
        });
    }

    // 3. Restore StoreItems
    console.log('Restoring StoreItems...');
    const items = extractData(lines, 'StoreItem');
    for (const row of items) {
        let [id, storeOrderId, categoryId, brand, model, quantity, remainingQuantity, purchaseDate, notes, isSerialized, serialNumber, createdAt, updatedAt] = row;
        if (!id || id === '\\.') continue;
        await prisma.storeItem.upsert({
            where: { id },
            update: {
                brand: fixMojibake(brand),
                model: fixMojibake(model),
                quantity: parseInt(quantity),
                remainingQuantity: parseInt(remainingQuantity),
                serialNumber: fixMojibake(serialNumber),
                notes: fixMojibake(notes)
            },
            create: {
                id, storeOrderId, categoryId,
                brand: fixMojibake(brand),
                model: fixMojibake(model),
                quantity: parseInt(quantity),
                remainingQuantity: parseInt(remainingQuantity),
                purchaseDate: purchaseDate !== '\\N' ? new Date(purchaseDate) : null,
                notes: fixMojibake(notes),
                isSerialized: isSerialized === 't',
                serialNumber: fixMojibake(serialNumber),
                createdAt: new Date(createdAt),
                updatedAt: new Date(updatedAt)
            }
        });
    }

    // 4. Restore Assets
    console.log('Restoring Assets...');
    const assets = extractData(lines, 'Asset');
    for (const row of assets) {
        let [id, assetCode, categoryId, brand, model, serialNumber, specs, macAddress, purchaseDate, warrantyExpiry, status, companyId, phoneNumber, createdAt] = row;
        if (!id || id === '\\.') continue;
        await prisma.asset.upsert({
            where: { id },
            update: {
                brand: fixMojibake(brand),
                model: fixMojibake(model),
                serialNumber: fixMojibake(serialNumber),
                specs: fixMojibake(specs),
                phoneNumber: fixMojibake(phoneNumber)
            },
            create: {
                id, assetCode, categoryId,
                brand: fixMojibake(brand),
                model: fixMojibake(model),
                serialNumber: fixMojibake(serialNumber),
                specs: fixMojibake(specs),
                macAddress: macAddress === '\\N' ? null : macAddress,
                purchaseDate: new Date(purchaseDate),
                warrantyExpiry: (warrantyExpiry && warrantyExpiry !== '\\N') ? new Date(warrantyExpiry) : null,
                status: status as any,
                groupId: (companyId && companyId !== '\\N') ? companyId : null,
                phoneNumber: fixMojibake(phoneNumber),
                createdAt: new Date(createdAt)
            }
        });
    }

    // 5. Restore AssetAssignments
    console.log('Restoring AssetAssignments...');
    const assignments = extractData(lines, 'AssetAssignment');
    for (const row of assignments) {
        let [id, assetId, employeeId, assignedDate, returnDate, conditionNotes, accountable, responsible, companyId, company, department, unit, requestNo, assignedById, createdAt] = row;
        if (!id || id === '\\.' || employeeId === '\\N') continue;
        await prisma.assetAssignment.upsert({
            where: { id },
            update: { conditionNotes: fixMojibake(conditionNotes) },
            create: {
                id, assetId, employeeId,
                assignedDate: new Date(assignedDate),
                returnDate: (returnDate && returnDate !== '\\N') ? new Date(returnDate) : null,
                conditionNotes: fixMojibake(conditionNotes),
                accountable: accountable === 't' ? 't' : 'f',
                responsible: responsible === 't' ? 't' : 'f',
                assignedById: assignedById !== '\\N' ? assignedById : 'SYSTEM',
                groupId: (companyId && companyId !== '\\N') ? companyId : null,
                createdAt: new Date(createdAt)
            }
        });
    }

    console.log('--- RESTORATION COMPLETE ---');
}

function extractData(lines: string[], tableName: string): string[][] {
    const data: string[][] = [];
    let insideBlock = false;
    const startPattern = new RegExp(`COPY public\\.?["']?${tableName}["']?`, 'i');
    for (const line of lines) {
        if (startPattern.test(line) && line.includes('FROM stdin;')) {
            insideBlock = true; continue;
        }
        if (insideBlock) {
            if (line.trim() === '\\.') { insideBlock = false; break; }
            data.push(line.split('\t'));
        }
    }
    return data;
}

main().catch(console.error).finally(async () => { await prisma.$disconnect(); });
