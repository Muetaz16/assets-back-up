import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

// CP437 Mapping (The original source encoding that was misinterpreted)
// Maps Unicode characters (from the mojibake) back to their original 0-255 byte values.
const CP437_REVERSE: Record<string, number> = {};

// We build the map for the relevant range (0x80 to 0xFF)
const cp437_chars = [
    '\u00C7', '\u00FC', '\u00E9', '\u00E2', '\u00E4', '\u00E0', '\u00E5', '\u00E7', '\u00EA', '\u00EB', '\u00E8', '\u00EF', '\u00EE', '\u00EC', '\u00C4', '\u00C5', // 80-8F
    '\u00C9', '\u00E6', '\u00C6', '\u00F4', '\u00F6', '\u00F2', '\u00FB', '\u00F9', '\u00FF', '\u00D6', '\u00DC', '\u00A2', '\u00A3', '\u00A5', '\u20A7', '\u0192', // 90-9F
    '\u00E1', '\u00ED', '\u00F3', '\u00FA', '\u00F1', '\u00D1', '\u00AA', '\u00BA', '\u00BF', '\u2310', '\u00AC', '\u00BD', '\u00BC', '\u00A1', '\u00AB', '\u00BB', // A0-AF
    '\u2591', '\u2592', '\u2593', '\u2502', '\u2524', '\u2561', '\u2562', '\u2556', '\u2555', '\u2563', '\u2551', '\u2557', '\u255D', '\u255C', '\u255B', '\u2510', // B0-BF
    '\u2514', '\u2534', '\u252C', '\u251C', '\u2500', '\u253C', '\u255E', '\u255F', '\u255A', '\u2554', '\u2569', '\u2566', '\u2560', '\u2550', '\u256C', '\u2567', // C0-CF
    '\u2568', '\u2564', '\u2565', '\u2559', '\u2558', '\u2552', '\u2553', '\u256B', '\u256A', '\u2518', '\u250C', '\u2588', '\u2584', '\u258C', '\u2590', '\u2580', // D0-DF
    '\u03B1', '\u00DF', '\u0393', '\u03C0', '\u03A3', '\u03C3', '\u00B5', '\u03C4', '\u03A6', '\u0398', '\u03A9', '\u03B4', '\u221E', '\u03C6', '\u03B5', '\u2229', // E0-EF
    '\u2261', '\u00B1', '\u2265', '\u2264', '\u2320', '\u2321', '\u00F7', '\u2248', '\u00B0', '\u2219', '\u00B7', '\u221A', '\u207F', '\u00B2', '\u25A0', '\u00A0'  // F0-FF
];

for (let i = 0; i < cp437_chars.length; i++) {
    CP437_REVERSE[cp437_chars[i]] = 0x80 + i;
}

function fixMojibake(text: string): string {
    if (!text) return text;
    
    const bytes: number[] = [];
    let hasMojibake = false;
    
    for (let i = 0; i < text.length; i++) {
        const char = text[i];
        const code = text.charCodeAt(i);
        
        if (CP437_REVERSE[char] !== undefined) {
            bytes.push(CP437_REVERSE[char]);
            hasMojibake = true;
        } else if (code < 128) {
            bytes.push(code);
        } else {
            // Keep original high-code characters if they don't match CP437 reverse map?
            // Or maybe they are part of another encoding.
            // For now, let's see if this works.
            bytes.push(code & 0xFF); 
        }
    }
    
    if (!hasMojibake) return text;

    try {
        const buffer = Buffer.from(bytes);
        return buffer.toString('utf8');
    } catch (e) {
        return text;
    }
}

async function main() {
    console.log('--- RECOVERING ARABIC TEXT (CP437 FULL MAP) ---');

    const assets = await prisma.asset.findMany();

    let fixCount = 0;
    for (const asset of assets) {
        const fixedBrand = fixMojibake(asset.brand);
        const fixedModel = fixMojibake(asset.model);
        const fixedSpecs = fixMojibake(asset.specs || '');

        if (fixedBrand !== asset.brand || fixedModel !== asset.model || (asset.specs && fixedSpecs !== asset.specs)) {
            console.log(`Fixing Asset ${asset.assetCode}:`);
            if (fixedBrand !== asset.brand) console.log(`  Brand: ${asset.brand} -> ${fixedBrand}`);
            if (fixedModel !== asset.model) console.log(`  Model: ${asset.model} -> ${fixedModel}`);
            
            await prisma.asset.update({
                where: { id: asset.id },
                data: {
                    brand: fixedBrand,
                    model: fixedModel,
                    specs: fixedSpecs || asset.specs
                }
            });
            fixCount++;
        }
    }

    console.log(`--- RECOVERY COMPLETE: ${fixCount} assets fixed ---`);
}

main().catch(console.error).finally(() => prisma.$disconnect());
