$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $RepoRoot

Write-Host "=== 1. 校验岗位数据库 Schema ===" -ForegroundColor Cyan
node scripts/validate_catalog.mjs

Write-Host "`n=== 2. 生成单文件离线预览包 ===" -ForegroundColor Cyan
node scripts/export_offline.mjs

Write-Host "`n=== 3. 构建 Worker 产物 ===" -ForegroundColor Cyan
node worker/build.mjs

Write-Host "`n=== 4. 本地 Python 巡检 Dry-Run（仅试跑，不改写文件） ===" -ForegroundColor Cyan
if (Get-Command python -ErrorAction SilentlyContinue) {
    python -c "import requests, bs4" 2>$null
    if ($LASTEXITCODE -eq 0) {
        python scripts/daily_update.py --dry-run
    } else {
        Write-Host "跳过 Python Dry-Run：如需本地试跑，请先执行 pip install requests beautifulsoup4" -ForegroundColor Yellow
    }
} else {
    Write-Host "未检测到 python，跳过本地 Dry-Run（GitHub Actions 云端运行不受影响）" -ForegroundColor Yellow
}

Write-Host "`n=== 5. 检查 Git 仓库状态 ===" -ForegroundColor Cyan
git status -sb
git remote -v

Write-Host "`n下一步：按 DEPLOY_WECHAT.md 推送到 GitHub 并绑定腾讯云 EdgeOne Pages 即可生成微信直开链接。" -ForegroundColor Green
