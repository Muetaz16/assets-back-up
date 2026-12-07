const fs = require('fs');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Read the original UTF-16LE file
  const sqlContent = fs.readFileSync('backups/2026-04-28/it_asset_tracking_2026-04-28.sql', 'utf16le');
  const lines = sqlContent.split('\n').map(l => l.replace('\r', ''));
  
  let inAssetCat = false;
  let inEmployee = false;
  let updateCount = 0;

  console.log('Starting Arabic text restoration from original UTF-16LE backup...');

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    if (line.startsWith('COPY public."AssetCategory"')) {
      inAssetCat = true;
      continue;
    }
    if (line.startsWith('COPY public."Employee"')) {
      inEmployee = true;
      continue;
    }

    if (line === '\\.') {
      inAssetCat = false;
      inEmployee = false;
    }

    if (inAssetCat && line.trim().length > 0) {
      const parts = line.split('\t');
      if (parts.length >= 2) {
        const id = parts[0];
        const name = parts[1];
        try {
          await prisma.assetCategory.update({
            where: { id },
            data: { name }
          });
          updateCount++;
        } catch (err) {
          // Skip if record doesn't exist
        }
      }
    }

    if (inEmployee && line.trim().length > 0) {
      const parts = line.split('\t');
      // id is parts[0], fullName is parts[1], fullNameArabic is parts[14]
      if (parts.length > 14) {
        const id = parts[0];
        const fullName = parts[1];
        const fullNameArabic = parts[14] === '\\N' ? null : parts[14];
        
        try {
          await prisma.employee.update({
            where: { id },
            data: { fullName, fullNameArabic }
          });
          updateCount++;
        } catch (err) {
          // Skip if record doesn't exist
        }
      }
    }
  }

  console.log(`Finished! Total records updated: ${updateCount}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
