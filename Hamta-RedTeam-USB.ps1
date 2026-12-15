<#
=====================================================================
  AI Red Team USB - hamtningsskript
  Laddar ner de automatiserbara delarna (Ventoy, Kali-ISO, SecLists,
  Ollama-installer) till en mapp pa datorn. Sedan installerar DU Ventoy
  pa stickan (det formaterar om den) och kopierar over filerna.

  VIKTIGT - SCOPE & TILLSTAND:
  Endast for system du ager eller har skriftligt tillstand att testa,
  samt CTF och forskning. Att attackera frammande system ar olagligt.

  Anvandning:
    powershell -ExecutionPolicy Bypass -File .\Hamta-RedTeam-USB.ps1
    (valfritt)  -Dest "D:\nagon\mapp"   for annan nedladdningsmapp
=====================================================================
#>
param(
  [string]$Dest = "$env:USERPROFILE\Desktop\RedTeam-USB-staging"
)

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ProgressPreference = 'Continue'

Write-Host ""
Write-Host "==== AI Red Team USB - hamtning ====" -ForegroundColor Magenta
Write-Host "Endast for auktoriserad testning, CTF och forskning." -ForegroundColor Yellow
Write-Host ""

if (-not (Test-Path $Dest)) { New-Item -ItemType Directory -Path $Dest -Force | Out-Null }
Write-Host "Nedladdningsmapp: $Dest" -ForegroundColor Green
Write-Host ""

function Save-File {
  param([string]$Url, [string]$OutFile)
  $name = Split-Path $OutFile -Leaf
  if (Test-Path $OutFile) {
    Write-Host ("  [hoppar over, finns redan] {0}" -f $name) -ForegroundColor DarkGray
    return
  }
  Write-Host ("  [hamtar] {0}" -f $name) -ForegroundColor Cyan
  try {
    Start-BitsTransfer -Source $Url -Destination $OutFile -ErrorAction Stop
    Write-Host ("  [klar]   {0}" -f $name) -ForegroundColor Green
  } catch {
    try {
      Invoke-WebRequest -Uri $Url -OutFile $OutFile -UseBasicParsing -ErrorAction Stop
      Write-Host ("  [klar]   {0}" -f $name) -ForegroundColor Green
    } catch {
      Write-Host ("  [MISSLYCKADES] {0} - {1}" -f $name, $_.Exception.Message) -ForegroundColor Red
    }
  }
}

# --- 1. Ventoy (senaste Windows-versionen via GitHub) ---
Write-Host "1/5  Ventoy (gor stickan bootbar for flera ISO:er)" -ForegroundColor White
try {
  $rel = Invoke-RestMethod -Uri "https://api.github.com/repos/ventoy/Ventoy/releases/latest" -Headers @{ "User-Agent" = "redteam-usb" } -ErrorAction Stop
  $asset = $rel.assets | Where-Object { $_.name -like "*windows.zip" } | Select-Object -First 1
  if ($asset) { Save-File $asset.browser_download_url (Join-Path $Dest $asset.name) }
  else { Write-Host "  kunde inte hitta Windows-zip - oppnar sidan" -ForegroundColor Yellow; Start-Process "https://www.ventoy.net/en/download.html" }
} catch {
  Write-Host "  GitHub-API misslyckades - oppnar Ventoys sida" -ForegroundColor Yellow
  Start-Process "https://www.ventoy.net/en/download.html"
}
Write-Host ""

# --- 2. Kali Linux (live-ISO, ~4 GB) ---
Write-Host "2/5  Kali Linux live-ISO (~4 GB) + kontrollsummor" -ForegroundColor White
$kaliBase = "https://cdimage.kali.org/current/"
try {
  $idx = Invoke-WebRequest -Uri $kaliBase -UseBasicParsing -ErrorAction Stop
  $m = [regex]::Match($idx.Content, 'kali-linux-[0-9.]+-live-amd64\.iso')
  if ($m.Success) {
    $isoName = $m.Value
    Save-File ($kaliBase + $isoName) (Join-Path $Dest $isoName)
    Save-File ($kaliBase + "SHA256SUMS") (Join-Path $Dest "kali-SHA256SUMS.txt")
    Write-Host "  (verifiera med: Get-FileHash '$isoName' -Algorithm SHA256  -> jamfor med kali-SHA256SUMS.txt)" -ForegroundColor DarkGray
  } else {
    Write-Host "  hittade ingen ISO i listningen - oppnar Kalis sida" -ForegroundColor Yellow
    Start-Process "https://www.kali.org/get-kali/#kali-live"
  }
} catch {
  Write-Host "  kunde inte lasa Kalis katalog - oppnar sidan" -ForegroundColor Yellow
  Start-Process "https://www.kali.org/get-kali/#kali-live"
}
Write-Host ""

# --- 3. Parrot Security (oppnar sidan - valj spegel sjalv) ---
Write-Host "3/5  Parrot Security OS (~5 GB) - oppnar nedladdningssidan (valj spegel)" -ForegroundColor White
Start-Process "https://parrotsec.org/download/"
Write-Host ""

# --- 4. SecLists (ordlistor, ~1-2 GB) ---
Write-Host "4/5  SecLists (ordlistor)" -ForegroundColor White
Save-File "https://github.com/danielmiessler/SecLists/archive/refs/heads/master.zip" (Join-Path $Dest "SecLists-master.zip")
Write-Host ""

# --- 5. Ollama (lokal AI - installer; modell hamtas efterat) ---
Write-Host "5/5  Ollama-installer (lokal AI)" -ForegroundColor White
Save-File "https://ollama.com/download/OllamaSetup.exe" (Join-Path $Dest "OllamaSetup.exe")
Write-Host ""

# --- Sammanfattning ---
Write-Host "==== Nedladdning klar ====" -ForegroundColor Magenta
Write-Host "Innehall i $Dest :" -ForegroundColor Green
Get-ChildItem -Path $Dest -File | ForEach-Object {
  "{0,-40}  {1,8:N1} MB" -f $_.Name, ($_.Length / 1MB)
}
Write-Host ""
Write-Host "NASTA STEG (gors av dig - kraver att stickan formateras om):" -ForegroundColor Yellow
Write-Host "  1. Packa upp Ventoy-zip:en, kor Ventoy2Disk.exe, valj din USB och Install."
Write-Host "     OBS: detta RADERAR allt pa stickan. Datapartitionen blir exFAT"
Write-Host "     sa att ISO:er over 4 GB far plats."
Write-Host "  2. Kopiera Kali-/Parrot-ISO:erna rakt till stickans datapartition."
Write-Host "  3. Packa upp SecLists-master.zip till stickan."
Write-Host "  4. Installera Ollama (OllamaSetup.exe), kor sedan:  ollama pull llama3.1"
Write-Host "  5. Boota fran USB -> valj ISO i Ventoy-menyn. Klart."
Write-Host ""
Write-Host "Full guide: USB-AI-Red-Team-Guide.md (i denna mapp)." -ForegroundColor DarkGray
Write-Host "Testa bara mot system du ager eller har tillstand till." -ForegroundColor Yellow
