<# PSScriptAnalyzer rule exclusions #>
<#PSScriptAnalyzer -ExcludeRules PSAvoidUsingWriteHost, PSPossibleIncorrectComparisonWithNull #>
<#
deploy-to-vps.ps1

Usage examples:

# With passwordless SSH key:
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
.\deploy-to-vps.ps1 -Host 38.242.250.61 -User deployuser -RemotePath /var/www/tiny-games -KeyPath C:\Users\zacdi\.ssh\tiny_games_key

# Without key (you will be prompted for password by scp/ssh):
Set-Location 'C:\Users\zacdi\Downloads\Psxr'
.\deploy-to-vps.ps1 -Host 38.242.250.61 -User deployuser -RemotePath /var/www/tiny-games

This script compresses the current folder (site files) to a zip, uploads it to /tmp on the VPS, unpacks it into a temporary folder and then rsyncs to the final remote path.
Requires `scp` and `ssh` available in your PowerShell environment (OpenSSH client on Windows). The remote user must have sudo privileges to move files into system directories and reload the webserver.
#>

param(
    [Parameter(Mandatory=$true)] [string]$Host,
    [Parameter(Mandatory=$true)] [string]$User,
    [Parameter(Mandatory=$true)] [string]$RemotePath,
    [string]$KeyPath
)

$ScriptDir = (Get-Location).Path
$timestamp = (Get-Date).ToString('yyyyMMddHHmmss')
$zipName = "tiny-games-$timestamp.zip"
$zipPath = Join-Path $ScriptDir $zipName

Write-Host "Creating ZIP of current directory as $zipName..." -ForegroundColor Cyan
# Create zip of current directory contents (excluding node_modules and .git if present)
$exclude = @('node_modules','.git')
# gather files to include
$items = Get-ChildItem -Path $ScriptDir -Force | Where-Object { $exclude -notcontains $_.Name }
if (Test-Path $zipPath) { Remove-Item $zipPath -Force }
Compress-Archive -Path $items.FullName -DestinationPath $zipPath -Force

if (-not (Test-Path $zipPath)) {
    Write-Host "Failed to create ZIP file. Aborting." -ForegroundColor Red
    Exit 1
}

# choose scp/pscp
$scpCmd = 'scp'
$pscpPath = Get-Command pscp.exe -ErrorAction SilentlyContinue
if ($pscpPath) { $scpCmd = 'pscp' }

# Build remote target for scp (avoiding Pylance false positives)
$remoteTmp = "/tmp/$zipName"
$remoteHost = "$User@$Host"
$remoteLoc = "${remoteHost}:${remoteTmp}"

Write-Host "Uploading $zipName to $remoteHost" -ForegroundColor Cyan
if ($scpCmd -eq 'pscp') {
    if ($KeyPath) {
        & pscp.exe -i $KeyPath $zipPath $remoteLoc
    } else {
        & pscp.exe $zipPath $remoteLoc
    }
} else {
    if ($KeyPath) {
        & scp -i $KeyPath $zipPath $remoteLoc
    } else {
        & scp $zipPath $remoteLoc
    }
}

if ($LASTEXITCODE -ne 0) {
    Write-Host "Upload failed (scp returned exit code $LASTEXITCODE). Aborting." -ForegroundColor Red
    Exit 1
}

# Build remote commands to extract and deploy
$remoteTempDir = "/tmp/tiny-games-deploy-$timestamp"
$remoteScript = @'
set -e
remoteTempDir="REMOTE_TEMP_DIR_PLACEHOLDER"
remoteTmp="REMOTE_TMP_PLACEHOLDER"
RemotePath="REMOTE_PATH_PLACEHOLDER"

rm -rf "$remoteTempDir"
mkdir -p "$remoteTempDir"
unzip -o "$remoteTmp" -d "$remoteTempDir"
sudo mkdir -p "$RemotePath"
sudo rsync -a --delete "$remoteTempDir/" "$RemotePath/"
sudo chown -R www-data:www-data "$RemotePath" || true
rm -f "$remoteTmp"
rm -rf "$remoteTempDir"
echo 'DEPLOY_COMPLETE'
'@

# Replace placeholders with actual values
$remoteScript = $remoteScript.Replace("REMOTE_TEMP_DIR_PLACEHOLDER", $remoteTempDir)
$remoteScript = $remoteScript.Replace("REMOTE_TMP_PLACEHOLDER", $remoteTmp)
$remoteScript = $remoteScript.Replace("REMOTE_PATH_PLACEHOLDER", $RemotePath)

Write-Host "Running remote deploy commands on $remoteHost ..." -ForegroundColor Cyan
if ($KeyPath) {
    & ssh -i $KeyPath $remoteHost bash -s @($remoteScript)
} else {
    & ssh $remoteHost bash -s @($remoteScript)
}

if ($LASTEXITCODE -ne 0) {
    Write-Host "Remote deployment commands failed (exit code $LASTEXITCODE). Check SSH output above." -ForegroundColor Red
    Exit 1
}

Write-Host "Deployment finished. Files deployed to $RemotePath" -ForegroundColor Green
Write-Host "You may need to reload nginx on the VPS: sudo systemctl reload nginx" -ForegroundColor Yellow
