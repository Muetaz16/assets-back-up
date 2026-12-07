$ErrorActionPreference = "Stop"

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $PSScriptRoot "backups"
$tempDir = Join-Path $backupDir "temp_$timestamp"
$dbBackupFile = Join-Path $tempDir "db_backup.sql"
$zipFile = Join-Path $backupDir "IT-ASSEST-BACKUP-$timestamp.zip"

if (!(Test-Path $backupDir)) {
    New-Item -ItemType Directory -Path $backupDir | Out-Null
}
New-Item -ItemType Directory -Path $tempDir | Out-Null

Write-Host "--- Starting Data Backup ---" -ForegroundColor Yellow

# 1. Backup DB
Write-Host "Step 1: Backing up PostgreSQL database..." -ForegroundColor Gray
$pgDumpPath = "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"
$env:PGPASSWORD = "12341234"
try {
    & $pgDumpPath -U postgres -h localhost -p 5432 -d it_asset_tracking -f $dbBackupFile
    Write-Host "Database backup successful." -ForegroundColor Green
} catch {
    Write-Host "Error backing up database." -ForegroundColor Red
    exit 1
} finally {
    Remove-Item env:PGPASSWORD
}

# 2. Copy Source using Robocopy (Better at excluding node_modules)
Write-Host "Step 2: Copying source files (excluding node_modules)..." -ForegroundColor Gray
$foldersToCopy = @("backend", "frontend", "prisma")
foreach ($folder in $foldersToCopy) {
    $src = Join-Path $PSScriptRoot $folder
    $dest = Join-Path $tempDir $folder
    if (Test-Path $src) {
        # Robocopy returns exit codes that aren't errors (1 means files copied)
        robocopy $src $dest /E /XD node_modules .git dist build .vite /XF .env | Out-Null
    }
}
$rootFiles = @("package.json", "package-lock.json", ".gitignore")
foreach ($file in $rootFiles) {
    if (Test-Path (Join-Path $PSScriptRoot $file)) {
        Copy-Item (Join-Path $PSScriptRoot $file) $tempDir
    }
}

# Copy .env files as templates
if (Test-Path (Join-Path $PSScriptRoot ".env")) {
    Copy-Item (Join-Path $PSScriptRoot ".env") (Join-Path $tempDir ".env.example")
}
if (Test-Path (Join-Path $PSScriptRoot "backend\.env")) {
    Copy-Item (Join-Path $PSScriptRoot "backend\.env") (Join-Path $tempDir "backend\.env.example")
}

# 3. Create Restore Script
Write-Host "Step 3: Creating restore script and README..." -ForegroundColor Gray
$restoreLines = @(
    '`$ErrorActionPreference = "Stop"',
    'Write-Host "--- Starting System Restoration ---" -ForegroundColor Yellow',
    'Write-Host "Step 1: Restoring database..." -ForegroundColor Gray',
    '`$env:PGPASSWORD = "12341234"',
    'try {',
    '    & psql -U postgres -h localhost -p 5432 -c "CREATE DATABASE it_asset_tracking;" 2>`$null',
    '    & psql -U postgres -h localhost -p 5432 -d it_asset_tracking -f db_backup.sql',
    '    Write-Host "Database restoration successful." -ForegroundColor Green',
    '} catch {',
    '    Write-Host "Error restoring database." -ForegroundColor Red',
    '} finally {',
    '    Remove-Item env:PGPASSWORD',
    '}',
    '',
    'Write-Host "Step 2: Restoring environment files..." -ForegroundColor Gray',
    'if (Test-Path ".env.example") {',
    '    if (!(Test-Path ".env")) {',
    '        Copy-Item ".env.example" ".env"',
    '        Write-Host "Root .env file created." -ForegroundColor Green',
    '    }',
    '}',
    'if (Test-Path "backend/.env.example") {',
    '    if (!(Test-Path "backend/.env")) {',
    '        Copy-Item "backend/.env.example" "backend/.env"',
    '        Write-Host "Backend .env file created." -ForegroundColor Green',
    '    }',
    '}',
    '',
    'Write-Host "Step 3: Installing project dependencies..." -ForegroundColor Gray',
    'Write-Host "Installing backend dependencies..." -ForegroundColor Gray',
    'cd backend; npm install; cd ..',
    'Write-Host "Installing frontend dependencies..." -ForegroundColor Gray',
    'cd frontend; npm install; cd ..',
    'Write-Host "--- Restoration Complete! ---" -ForegroundColor Green',
    'Write-Host "To run the application:" -ForegroundColor Yellow',
    'Write-Host "1. Start backend: cd backend; npm run dev" -ForegroundColor Cyan',
    'Write-Host "2. Start frontend: cd frontend; npm run dev" -ForegroundColor Cyan'
)
$restoreScriptPath = Join-Path $tempDir "restore-data.ps1"
$restoreLines | Out-File -FilePath $restoreScriptPath -Encoding utf8

$readmeLines = @(
    '# IT Asset Management - Restore Instructions',
    '',
    '## How to Restore',
    '1. Extract ZIP.',
    '2. Run: .\restore-data.ps1'
)
$readmePath = Join-Path $tempDir "README_RESTORE.md"
$readmeLines | Out-File -FilePath $readmePath -Encoding utf8

# 4. Zip
Write-Host "Step 4: Compressing backup..." -ForegroundColor Gray
Compress-Archive -Path "$tempDir\*" -DestinationPath $zipFile -Force

# 5. Cleanup
Remove-Item -Path $tempDir -Recurse -Force

# Clean up any old temp folders
Get-ChildItem -Path $backupDir -Filter "temp_*" | Remove-Item -Recurse -Force

Write-Host "--- Backup Completed Successfully! ---" -ForegroundColor Green
Write-Host "Your backup is located at: $zipFile" -ForegroundColor Cyan
