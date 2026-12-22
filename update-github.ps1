# Script PowerShell : Tester, Compiler & Mettre a jour GitHub (APEX F1)
param(
    [string]$Message = "Visual polish & improvements",
    [string]$Tag = ""
)

$ErrorActionPreference = "Stop"
Set-Location "C:\Users\alexd\.gemini\antigravity\scratch\apex-f1-sim"

Write-Host "1/4 Verification des tests fonctionnels..." -ForegroundColor Cyan
npx esbuild scripts/functionalTests.ts --bundle --platform=node --format=esm --outfile=scripts/functionalTests.mjs
node scripts/functionalTests.mjs
Remove-Item scripts/functionalTests.mjs -Force

Write-Host "2/4 Compilation web (TypeScript + Vite)..." -ForegroundColor Cyan
npm run build

Write-Host "3/4 Envoi des modifications sur GitHub..." -ForegroundColor Cyan
git status -s
git add .
git commit -m $Message
git push origin main

if ($Tag -ne "") {
    Write-Host "4/4 Creation & envoi du tag Release $Tag..." -ForegroundColor Cyan
    git tag $Tag
    git push origin $Tag
} else {
    Write-Host "4/4 Termine ! GitHub Pages et le workflow APK se mettent a jour automatiquement." -ForegroundColor Green
}

Write-Host "Site en ligne : https://a13xi534.github.io/Apex-F1/" -ForegroundColor Yellow
Write-Host "Actions CI    : https://github.com/A13xi534/Apex-F1/actions" -ForegroundColor Yellow
