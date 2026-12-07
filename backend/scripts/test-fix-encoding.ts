import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function main() {
    console.log('--- TESTING ENCODING FIX (IBM850) ---');

    const samples = [
        { original: '╪ú╪▒╪┤┘è┘ü', expected: 'أرشيف' },
        { original: '┘à┘â╪¬╪¿', expected: 'مكتب' },
        { original: '┘â╪▒╪│┘è', expected: 'كرسي' }
    ];

    for (const sample of samples) {
        try {
            const result = await prisma.$queryRawUnsafe(`
                SELECT 
                    $1 as original,
                    convert_from(convert_to($1, 'IBM850'), 'UTF8') as fixed
            `, sample.original);
            
            console.log(`Original: ${sample.original}`);
            console.log(`Fixed:    ${(result as any)[0].fixed}`);
            console.log('---');
        } catch (e) {
            console.error(`Error fixing ${sample.original}:`, e);
        }
    }
}

main().catch(console.error).finally(() => prisma.$disconnect());
