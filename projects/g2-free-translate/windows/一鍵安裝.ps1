# G2 Free Translate - Windows one-shot setup
# Paste into PowerShell and press Enter. No need to understand the commands.

$ErrorActionPreference = "Stop"
$Root = Join-Path $env:USERPROFILE "Desktop\g2-free-translate"
$ZipUrl = "https://github.com/k8711072-cmd/ai/archive/refs/heads/cursor/g2-free-translate-52f1.zip"
$ZipPath = Join-Path $env:TEMP "g2-free-translate.zip"
$ExtractRoot = Join-Path $env:TEMP "g2-free-translate-extract"

Write-Host ""
Write-Host "=== 1/4 下載專案到桌面 ===" -ForegroundColor Cyan
if (Test-Path $ExtractRoot) { Remove-Item -Recurse -Force $ExtractRoot }
Invoke-WebRequest -Uri $ZipUrl -OutFile $ZipPath
Expand-Archive -Path $ZipPath -DestinationPath $ExtractRoot -Force
$Inner = Get-ChildItem $ExtractRoot | Select-Object -First 1
if (Test-Path $Root) { Remove-Item -Recurse -Force $Root }
New-Item -ItemType Directory -Path $Root | Out-Null
Copy-Item -Recurse -Force (Join-Path $Inner.FullName "projects\g2-free-translate\*") $Root

Write-Host "=== 2/4 安裝 Python 套件 ===" -ForegroundColor Cyan
$Server = Join-Path $Root "local-server"
Set-Location $Server
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
  Write-Host "找不到 python。請先從 https://www.python.org/downloads/ 安裝，勾選 Add python.exe to PATH，再重跑本腳本。" -ForegroundColor Red
  exit 1
}
python -m venv .venv
& .\.venv\Scripts\python.exe -m pip install --upgrade pip
& .\.venv\Scripts\pip.exe install -r requirements.txt

Write-Host "=== 3/4 安裝眼鏡 App 套件 ===" -ForegroundColor Cyan
$Hub = Join-Path $Root "hub-app"
Set-Location $Hub
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Host "找不到 npm。請先從 https://nodejs.org/ 安裝 LTS，再重跑本腳本。" -ForegroundColor Red
  exit 1
}
npm install

Write-Host "=== 4/4 寫入啟動捷徑 ===" -ForegroundColor Cyan
$StartServer = Join-Path $Root "1-啟動翻譯伺服器.bat"
$StartHub = Join-Path $Root "2-啟動眼鏡App.bat"
@"
@echo off
cd /d "%~dp0local-server"
call .venv\Scripts\activate.bat
echo 正在啟動翻譯伺服器... 第一次會下載模型，請等待。
python -m server --host 0.0.0.0 --port 8765 --model small --no-nllb
pause
"@ | Set-Content -Encoding ASCII $StartServer

@"
@echo off
cd /d "%~dp0hub-app"
echo 正在啟動眼鏡 App...
start "g2-hub" cmd /k "npm run dev"
timeout /t 3 >nul
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do (
  set IP=%%a
  goto :got
)
:got
set IP=%IP: =%
echo.
echo 你的電腦 IP 可能是: %IP%
echo 請在另一個視窗執行下面這行（把 IP 換成上面的數字）:
echo npx --yes @evenrealities/evenhub-cli@latest qr --url "http://%IP%:5173"
echo.
echo 然後用 iPhone Even App 開發者模式掃 QR。
echo 手機設定填: ws://%IP%:8765
echo 並點一次「解鎖手機播音」
pause
"@ | Set-Content -Encoding ASCII $StartHub

Write-Host ""
Write-Host "完成！檔案在桌面: $Root" -ForegroundColor Green
Write-Host "接下來請依序雙擊:" -ForegroundColor Green
Write-Host "  1-啟動翻譯伺服器.bat"
Write-Host "  2-啟動眼鏡App.bat"
Write-Host ""
