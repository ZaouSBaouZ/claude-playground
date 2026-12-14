param([switch]$NoBrowser)

# ============================================================
#  NÄT - lokal server (PowerShell, inga installationer behövs)
#  Serverar NÄT-mappen på localhost så FreeHub (Claude) kan
#  anropas från webbläsaren, och öppnar NÄT automatiskt.
#  Startas enklast genom att dubbelklicka "Starta-NAT.cmd".
# ============================================================

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$rootPrefix = ([System.IO.Path]::GetFullPath($root)).TrimEnd('\') + '\'

# Hitta en ledig port (8777-8787) och starta servern där
$listener = New-Object System.Net.HttpListener
$port = 0
foreach ($p in 8777..8787) {
  try {
    $listener.Prefixes.Clear()
    $listener.Prefixes.Add("http://localhost:$p/")
    $listener.Start()
    $port = $p
    break
  } catch {
    # porten är upptagen - prova nästa
  }
}

if ($port -eq 0) {
  Write-Host ""
  Write-Host "  Kunde inte hitta en ledig port (8777-8787)." -ForegroundColor Red
  Write-Host "  Stang andra program och forsok igen."
  Read-Host "  Tryck Enter for att stanga"
  exit 1
}

$url = "http://localhost:$port/"

$mime = @{
  '.html'='text/html; charset=utf-8'; '.htm'='text/html; charset=utf-8'
  '.js'='text/javascript; charset=utf-8'; '.mjs'='text/javascript; charset=utf-8'
  '.css'='text/css; charset=utf-8'; '.json'='application/json; charset=utf-8'
  '.webmanifest'='application/manifest+json; charset=utf-8'
  '.svg'='image/svg+xml'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'
  '.gif'='image/gif'; '.ico'='image/x-icon'; '.webp'='image/webp'
  '.txt'='text/plain; charset=utf-8'; '.woff2'='font/woff2'; '.woff'='font/woff'
}

Clear-Host
Write-Host ""
Write-Host "   NAT kor nu pa $url" -ForegroundColor Cyan
Write-Host ""
Write-Host "   Lat det har fonstret vara oppet medan du anvander NAT." -ForegroundColor Yellow
Write-Host "   Stang fonstret nar du ar klar for att stanga av servern." -ForegroundColor Yellow
Write-Host ""

if (-not $NoBrowser) { Start-Process $url }

while ($listener.IsListening) {
  try { $ctx = $listener.GetContext() } catch { break }
  try {
    $rel = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath).TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($rel)) { $rel = 'index.html' }
    $rel = $rel -replace '/', '\'
    $full = [System.IO.Path]::GetFullPath((Join-Path $root $rel))
    if (-not $full.StartsWith($rootPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
      $ctx.Response.StatusCode = 403
    } elseif (Test-Path -LiteralPath $full -PathType Leaf) {
      $ext = [System.IO.Path]::GetExtension($full).ToLowerInvariant()
      $ct = $mime[$ext]; if (-not $ct) { $ct = 'application/octet-stream' }
      $bytes = [System.IO.File]::ReadAllBytes($full)
      $ctx.Response.ContentType = $ct
      $ctx.Response.ContentLength64 = $bytes.Length
      $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $ctx.Response.StatusCode = 404
      $b = [System.Text.Encoding]::UTF8.GetBytes('404 - hittades inte')
      $ctx.Response.OutputStream.Write($b, 0, $b.Length)
    }
  } catch {
    try { $ctx.Response.StatusCode = 500 } catch {}
  } finally {
    try { $ctx.Response.OutputStream.Close() } catch {}
    try { $ctx.Response.Close() } catch {}
  }
}
