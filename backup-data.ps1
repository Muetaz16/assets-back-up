$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $PSScriptRoot "backups"
$tempDir = Join-Path $backupDir "temp_$timestamp"
$dbBackupFile = Join-Path $tempDir "db_backup.sql"
$zipFile = Join-Path $backupDir "IT-ASSEST-BACKUP-$timestamp.zip"

# Create backup directory
if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
    Write-Host "Created backups directory." -ForegroundColor Cyan
}

# Create temp directory for packaging
New-Item -ItemType Directory -Path $tempDir | Out-Null

Write-Host "--- Starting Data Backup ---" -ForegroundColor Yellow

# 1. Backup PostgreSQL Database
Write-Host "Step 1: Backing up PostgreSQL database..." -ForegroundColor Gray
$env:PGPASSWORD = "admin123"
try {
    & pg_dump -U postgres -h localhost -p 5432 -d it_asset_tracking -f $dbBackupFile
    Write-Host "Database backup successful: $dbBackupFile" -ForegroundColor Green
} catch {
    Write-Host "Error backing up database. Ensure pg_dump is in your PATH." -ForegroundColor Red
    exit 1
} finally {
    Remove-Item env:PGPASSWORD
}

# 2. Copy Source Files (excluding node_modules)
Write-Host "Step 2: Copying source files..." -ForegroundColor Gray
$foldersToCopy = @("backend", "frontend", "prisma")
foreach ($folder in $foldersToCopy) {
    $src = Join-Path $PSScriptRoot $folder
    $dest = Join-Path $tempDir $folder
    if (Test-Path $src) {
        Copy-Item -Path $src -Destination $dest -Recurse -Exclude "node_modules", ".git", "dist", "build"
    }
}

# Copy root config files
$rootFiles = @("package.json", "package-lock.json", ".gitignore")
foreach ($file in $rootFiles) {
    if (Test-Path (Join-Path $PSScriptRoot $file)) {
        Copy-Item (Join-Path $PSScriptRoot $file) $tempDir
    }
}

# 3. Create Restore Script and README in the temp folder
Write-Host "Step 3: Creating restore script and README..." -ForegroundColor Gray
$restoreScriptContent = @"
`$ErrorActionPreference = "Stop"
Write-Host "--- Starting System Restoration ---" -ForegroundColor Yellow

# 1. Restore Database
Write-Host "Step 1: Restoring database..." -ForegroundColor Gray
`$env:PGPASSWORD = "admin123"
try {
    & psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE it_asset_tracking;" 2>`$null
    & psql -U postgres -h localhost -p 5432 -d it_asset_tracking -f db_backup.sql
    Write-Host "Database restoration successful." -ForegroundColor Green
} catch {
    Write-Host "Error restoring database. Ensure psql is in your PATH and database exists or can be created." -ForegroundColor Red
} finally {
    Remove-Item env:PGPASSWORD
}

# 2. Install Dependencies
Write-Host "Step 2: Installing project dependencies..." -ForegroundColor Gray
Write-Host "Installing backend dependencies..."
cd backend
npm install
cd ..

Write-Host "Installing frontend dependencies..."
cd frontend
npm install
cd ..

Write-Host "--- Restoration Complete! ---" -ForegroundColor Green
Write-Host "To start the system:"
Write-Host "1. In one terminal: cd backend; npm run dev"
Write-Host "2. In another terminal: cd frontend; npm run dev"
"@

$readmeContent = @"
# IT Asset Management - Restore Instructions

This backup contains the database dump and the project source code.

## Prerequisites on the New Device
1. **Node.js** (v18 or higher)
2. **PostgreSQL** (with 'postgres' user and 'admin123' password, or update the script)
3. **PostgreSQL Client Tools** (psql, pg_dump) must be in your system PATH.

## How to Restore
1. Extract this ZIP file to a folder on your new device.
2. Open PowerShell as Administrator in that folder.
3. If you haven't enabled scripts, run:
   ``Set-ExecutionPolicy RemoteSigned -Scope CurrentUser``
4. Run the restore script:
   ``.\restore-data.ps1``

## Starting the App
- Backend: `cd backend; npm run dev`
- Frontend: `cd frontend; npm run dev`
"@

$restoreScriptPath = Join-Path $tempDir "restore-data.ps1"
Set-Content -Path $restoreScriptPath -Value $restoreScriptContent

$readmePath = Join-Path $tempDir "README_RESTORE.md"
Set-Content -Path $readmePath -Value $readmeContent

# 4. Zip everything
Write-Host "Step 4: Compressing backup into ZIP archive..." -ForegroundColor Gray
Compress-Archive -Path "$tempDir\*" -DestinationPath $zipFile -Force

# 5. Cleanup temp files
Remove-Item -Path $tempDir -Recurse -Force

Write-Host "--- Backup Completed Successfully! ---" -ForegroundColor Green
Write-Host "Your backup is located at: $zipFile" -ForegroundColor Cyan
Write-Host "Copy this ZIP file to your new device and run 'restore-data.ps1' after unzipping." -ForegroundColor White
