import { execSync } from 'child_process';
import { writeFileSync } from 'fs';

const date = new Date().toISOString().replace(/T/, '_').replace(/\..+/, '').replace(/:/g, '-');
const filename = `backup_${date}.sql`;
const pgDumpPath = 'C:\\Program Files\\PostgreSQL\\18\\bin\\pg_dump.exe';
const dbUrl = 'postgresql://postgres:admin123@localhost:5432/it_asset_tracking';

try {
    process.env.PGPASSWORD = 'admin123';
    console.log(`Starting backup to ${filename}...`);
    execSync(`"${pgDumpPath}" -U postgres it_asset_tracking > ${filename}`);
    console.log(`Backup completed successfully: ${filename}`);
} catch (error) {
    console.error('Backup failed:', error.message);
    process.exit(1);
}
