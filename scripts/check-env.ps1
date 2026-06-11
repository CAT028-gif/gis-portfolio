# Env check script - verify Node / Python / Java / Git
# Usage: powershell -ExecutionPolicy Bypass -File scripts\check-env.ps1

[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$allOk = $true

Write-Host "`n=====  Env Check  =====" -ForegroundColor Cyan
Write-Host "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')`n"

# Node
try {
    $v = (node -v 2>&1).Trim()
    Write-Host "[Node  ]" -ForegroundColor Yellow -NoNewline
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host $v } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

# npm
try {
    $v = (npm -v 2>&1).Trim()
    Write-Host "[npm   ]" -ForegroundColor Yellow -NoNewline
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host "v$v" } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

# pnpm
try {
    $v = (pnpm -v 2>&1).Trim()
    Write-Host "[pnpm  ]" -ForegroundColor Yellow -NoNewline
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host "v$v" } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

# Python
try {
    $v = (python --version 2>&1).Trim()
    Write-Host "[Python]" -ForegroundColor Yellow -NoNewline
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host $v } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

# Java
Write-Host "[Java  ]" -ForegroundColor Yellow -NoNewline
try {
    $v = (java -version 2>&1 | Select-Object -First 1).Trim()
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host $v } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

# Maven
Write-Host "[Maven ]" -ForegroundColor Yellow -NoNewline
try {
    $v = (mvn --version 2>&1 | Select-Object -First 1).Trim()
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host $v } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

# Git
try {
    $v = (git --version 2>&1).Trim()
    Write-Host "[Git   ]" -ForegroundColor Yellow -NoNewline
    if ($v) { Write-Host "  OK  " -NoNewline -ForegroundColor Green; Write-Host $v } else { throw }
} catch { Write-Host "  MISSING" -ForegroundColor Red; $allOk = $false }

Write-Host "`n=========================" -ForegroundColor Cyan
if ($allOk) {
    Write-Host "All checks passed." -ForegroundColor Green
} else {
    Write-Host "Some tools missing - check PATH." -ForegroundColor Red
}
Write-Host ""