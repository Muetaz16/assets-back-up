const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Adding granular edit permissions to ITUser table...');
  
  try {
    // Add new columns if they don't exist
    await prisma.$executeRawUnsafe(`
      ALTER TABLE "ITUser" 
      ADD COLUMN IF NOT EXISTS "canEditAssets" BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS "canEditEmployees" BOOLEAN DEFAULT false,
      ADD COLUMN IF NOT EXISTS "canEditAssignments" BOOLEAN DEFAULT false
    `);
    
    console.log('Columns added successfully.');
    
    // Set default values for existing users if needed (optional since DEFAULT false is set)
    // For SuperAdmin, we might want to set these to true
    await prisma.$executeRawUnsafe(`
      UPDATE "ITUser" 
      SET "canEditAssets" = true, 
          "canEditEmployees" = true, 
          "canEditAssignments" = true 
      WHERE "role" = 'SUPERADMIN'
    `);
    
    console.log('SuperAdmin permissions updated.');
  } catch (error) {
    console.error('Error adding columns:', error);
  } finally {
    await prisma.$disconnect();
  }
}

main();
