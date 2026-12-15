<#
=====================================================================
  AI Red Team USB - hamtningsskript (minimalistiskt, automatiskt)
  Laddar ner en natt men komplett uppsattning till en mapp pa datorn.
  Sedan installerar DU Ventoy pa stickan (det formaterar om den) och
  kopierar over filerna. Guiden USB-AI-Red-Team-Guide.md har stegen.

  Hamtar automatiskt:
    - Ventoy (gor stickan bootbar)
    - Kali Linux live-ISO (~4 GB) + kontrollsummor
    - SecLists (ordlistor)         - laddas om om den ar ofullstandig
    - Nuclei + nuclei-templates    - automatiserad sarbarhetsskanning
    - PayloadsAllTheThings         - referens-payloads
    - SystemRescue-ISO             - reparation/radning
    - Ollama-installer + (om mojligt) en lokal AI-modell

  VIKTIGT - SCOPE & TILLSTAND:
  Endast for system du ager eller har skriftligt tillstand att testa,
  samt CTF och forskning. Att attackera frammande system ar olagligt.

  Anvandning:
    powershell -ExecutionPolicy Bypass -File .\Hamta-RedTeam-USB.ps1
    (valfritt)  -Dest "D:\mapp"          annan nedladdningsmapp
    (valfritt)  -Model "llama3.2:3b"     mindre modell (bare minimum)
    (valfritt)  -SkipModel               hoppa over AI-modellen
=====================================================================
#>
param(
  [string]$Dest = "$env:USERPROFILE\Desktop\RedTeam-USB-staging",
  [string]$Model = "qwen2.5-coder:7b",
  [switch]$SkipModel
)

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'Continue'

Write-Host ""
Write-Host "==== AI Red Team USB - hamtning (minimalistisk) ====" -ForegroundColor Magenta
Write-Host "Endast for auktoriserad testning, CTF och forskning." -ForegroundColor Yellow
Write-Host ""

if (-not (Test-Path $Dest)) { New-Item -ItemType Directory -Path $Dest -Force | Out-Null }
Write-Host "Nedladdningsmapp: $Dest" -ForegroundColor Green
Write-Host ""

function Save-File {
  param([string]$Url, [string]$OutFile, [int]$MinMB = 0)
  $name = Split-Path $OutFile -Leaf
  if (Test-Path $OutFile) {
    $mb = (Get-Item $OutFile).Length / 1MB
    if ($MinMB -gt 0 -and $mb -lt $MinMB) {
      Write-Host ("  [ofullstandig {0:N0} MB - laddar om] {1}" -f $mb, $name) -ForegroundColor Yellow
      Remove-Item $OutFile -Force
    } else {
      Write-Host ("  [hoppar over, finns] {0} ({1:N0} MB)" -f $name, $mb) -ForegroundColor DarkGray
      return
    }
  }
  Write-Host ("  [hamtar] {0}" -f $name) -ForegroundColor Cyan
  try {
    Start-BitsTransfer -Source $Url -Destination $OutFile -ErrorAction Stop
    Write-Host ("  [klar]   {0} ({1:N0} MB)" -f $name, ((Get-Item $OutFile).Length/1MB)) -ForegroundColor Green
  } catch {
    try {
      Invoke-WebRequest -Uri $Url -OutFile $OutFile -UseBasicParsing -ErrorAction Stop
      Write-Host ("  [klar]   {0} ({1:N0} MB)" -f $name, ((Get-Item $OutFile).Length/1MB)) -ForegroundColor Green
    } catch {
      Write-Host ("  [MISSLYCKADES] {0} - {1}" -f $name, $_.Exception.Message) -ForegroundColor Red
    }
  }
}

function Get-GithubAsset {
  param([string]$Repo, [string]$Pattern)
  try {
    $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases/latest" -Headers @{ "User-Agent" = "redteam-usb" } -ErrorAction Stop
    return ($rel.assets | Where-Object { $_.name -like $Pattern } | Select-Object -First 1)
  } catch { return $null }
}

# --- 1. Ventoy ---
Write-Host "1/7  Ventoy (gor stickan bootbar)" -ForegroundColor White
$v = Get-GithubAsset "ventoy/Ventoy" "*windows.zip"
if ($v) { Save-File $v.browser_download_url (Join-Path $Dest $v.name) }
else { Write-Host "  oppnar Ventoys sida" -ForegroundColor Yellow; Start-Process "https://www.ventoy.net/en/download.html" }
Write-Host ""

# --- 2. Kali Linux live-ISO ---
Write-Host "2/7  Kali Linux live-ISO (~4 GB) + kontrollsummor" -ForegroundColor White
$kaliBase = "https://cdimage.kali.org/current/"
try {
  $idx = Invoke-WebRequest -Uri $kaliBase -UseBasicParsing -ErrorAction Stop
  $m = [regex]::Match($idx.Content, 'kali-linux-[0-9.]+-live-amd64\.iso')
  if ($m.Success) {
    Save-File ($kaliBase + $m.Value) (Join-Path $Dest $m.Value) 1500
    Save-File ($kaliBase + "SHA256SUMS") (Join-Path $Dest "kali-SHA256SUMS.txt")
    Write-Host ("  (verifiera: Get-FileHash '{0}' -Algorithm SHA256  -> jamfor med kali-SHA256SUMS.txt)" -f $m.Value) -ForegroundColor DarkGray
  } else { Start-Process "https://www.kali.org/get-kali/#kali-live" }
} catch { Write-Host "  oppnar Kalis sida" -ForegroundColor Yellow; Start-Process "https://www.kali.org/get-kali/#kali-live" }
Write-Host ""

# --- 3. SecLists (laddas om om ofullstandig) ---
Write-Host "3/7  SecLists (ordlistor)" -ForegroundColor White
Save-File "https://codeload.github.com/danielmiessler/SecLists/zip/refs/heads/master" (Join-Path $Dest "SecLists-master.zip") 200
Write-Host ""

# --- 4. Nuclei + templates ---
Write-Host "4/7  Nuclei + nuclei-templates" -ForegroundColor White
$nu = Get-GithubAsset "projectdiscovery/nuclei" "*windows_amd64.zip"
if ($nu) { Save-File $nu.browser_download_url (Join-Path $Dest $nu.name) }
else { Write-Host "  kunde inte hamta Nuclei-binaren (hoppar over)" -ForegroundColor Yellow }
Save-File "https://codeload.github.com/projectdiscovery/nuclei-templates/zip/refs/heads/main" (Join-Path $Dest "nuclei-templates.zip") 10
Write-Host ""

# --- 5. PayloadsAllTheThings ---
Write-Host "5/7  PayloadsAllTheThings (referens-payloads)" -ForegroundColor White
Save-File "https://codeload.github.com/swisskyrepo/PayloadsAllTheThings/zip/refs/heads/master" (Join-Path $Dest "PayloadsAllTheThings.zip") 50
Write-Host ""

# --- 6. SystemRescue-ISO ---
Write-Host "6/7  SystemRescue (reparation/radning)" -ForegroundColor White
Save-File "https://sourceforge.net/projects/systemrescuecd/files/latest/download" (Join-Path $Dest "systemrescue.iso") 300
Write-Host ""

# --- 7. Ollama + lokal modell ---
Write-Host "7/7  Ollama (lokal AI) + modell" -ForegroundColor White
Save-File "https://ollama.com/download/OllamaSetup.exe" (Join-Path $Dest "OllamaSetup.exe") 100
if (-not $SkipModel) {
  $ollama = Get-Command ollama -ErrorAction SilentlyContinue
  if (-not $ollama) {
    $cand = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
    if (Test-Path $cand) { $ollama = $cand }
  } else { $ollama = $ollama.Source }
  if ($ollama) {
    Write-Host ("  hamtar modellen {0} (kan ta en stund)..." -f $Model) -ForegroundColor Cyan
    & $ollama pull $Model
    Write-Host "  modell klar. (Flytta till USB: satt env OLLAMA_MODELS till stickans sokvag)" -ForegroundColor DarkGray
  } else {
    Write-Host "  Ollama ar inte installerat an. Kor OllamaSetup.exe forst, sedan:" -ForegroundColor Yellow
    Write-Host ("    ollama pull {0}" -f $Model) -ForegroundColor Yellow
  }
} else { Write-Host "  (hoppar over modellen - SkipModel)" -ForegroundColor DarkGray }
Write-Host ""

# --- Sammanfattning ---
Write-Host "==== Nedladdning klar ====" -ForegroundColor Magenta
Write-Host "Innehall i $Dest :" -ForegroundColor Green
Get-ChildItem -Path $Dest -File | ForEach-Object { "{0,-44} {1,8:N0} MB" -f $_.Name, ($_.Length / 1MB) }
$tot = (Get-ChildItem -Path $Dest -File | Measure-Object Length -Sum).Sum / 1GB
Write-Host ("Totalt nedladdat: {0:N2} GB" -f $tot) -ForegroundColor Green
Write-Host ""
Write-Host "NASTA STEG (gors av dig - formaterar om stickan):" -ForegroundColor Yellow
Write-Host "  1. Packa upp Ventoy-zip, kor Ventoy2Disk.exe, valj USB, Install (RADERAR stickan)."
Write-Host "  2. Kopiera kali-...-live-amd64.iso och systemrescue.iso till stickan."
Write-Host "  3. Packa upp SecLists / nuclei-templates / PayloadsAllTheThings till stickan."
Write-Host "  4. Lagg nuclei.exe pa stickan. Installera Ollama; modellen ligger i %USERPROFILE%\.ollama."
Write-Host "  5. (Valfritt) Skapa en Ventoy-persistence-fil sa Kali minns dina andringar."
Write-Host "  6. Boota fran USB -> valj i Ventoy-menyn."
Write-Host ""
Write-Host "Full guide: USB-AI-Red-Team-Guide.md. Testa bara mot system du ager/har tillstand till." -ForegroundColor DarkGray
