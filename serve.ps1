# serve.ps1 - Start a simple local server or open index.html
# Usage: .\serve.ps1 (run from this folder or use full path)

Push-Location -Path $PSScriptRoot
try {
    $python = Get-Command python -ErrorAction SilentlyContinue
    if ($python) {
        Write-Host "Starting Python HTTP server on http://localhost:8000"
        Start-Process -FilePath python -ArgumentList "-m http.server 8000" -WindowStyle Hidden
        Start-Sleep -Seconds 1
        Start-Process "http://localhost:8000"
    } else {
        Write-Host "Python not found. Opening index.html directly in the default browser."
        Start-Process .\index.html
    }
} catch {
    Write-Error "Failed to start server or open the file: $_"
} finally {
    Pop-Location
}
