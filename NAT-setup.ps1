# NAT-setup.ps1
# Doper om mappen "Layers" till NAT (med svenskt A-prickar), skapar en svart
# app-ikon med vitt spindelnat, satter den som mappens ikon och lagger en
# genvag pa skrivbordet. Kor en gang.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

# Bygg namnet "N A-prickar T" via teckenkod (undviker teckenkodningsproblem)
$AE   = [char]0x00C4            # A med tva prickar
$name = 'N' + $AE + 'T'

$desktop = [Environment]::GetFolderPath('Desktop')
$old     = Join-Path $desktop 'Layers'
$folder  = Join-Path $desktop $name

# 1) Byt namn Layers -> NAT (om det behovs)
if (Test-Path $old) {
    if (-not (Test-Path $folder)) { Rename-Item -LiteralPath $old -NewName $name }
}
if (-not (Test-Path $folder)) { throw "Hittar varken 'Layers' eller mappen $name pa skrivbordet." }

# 2) Rita ikonen (svart rundad ruta + vitt spindelnat) -> PNG
$sz  = 256
$bmp = New-Object System.Drawing.Bitmap($sz, $sz)
$g   = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.Clear([System.Drawing.Color]::Transparent)

$d    = 112
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$path.AddArc(0, 0, $d, $d, 180, 90)
$path.AddArc($sz - $d, 0, $d, $d, 270, 90)
$path.AddArc($sz - $d, $sz - $d, $d, $d, 0, 90)
$path.AddArc(0, $sz - $d, $d, $d, 90, 90)
$path.CloseFigure()
$g.FillPath([System.Drawing.Brushes]::Black, $path)

$pen = New-Object System.Drawing.Pen([System.Drawing.Color]::White, 3.5)
$cx = 128.0; $cy = 128.0; $R = 100.0; $spokes = 12; $rings = 4
for ($i = 0; $i -lt $spokes; $i++) {
    $a = $i / $spokes * 2 * [Math]::PI
    $g.DrawLine($pen, [float]$cx, [float]$cy, [float]($cx + [Math]::Cos($a) * $R), [float]($cy + [Math]::Sin($a) * $R))
}
for ($ri = 1; $ri -le $rings; $ri++) {
    $rr = $R * $ri / $rings
    $pts = @()
    for ($i = 0; $i -lt $spokes; $i++) {
        $a = $i / $spokes * 2 * [Math]::PI
        $pts += New-Object System.Drawing.PointF([float]($cx + [Math]::Cos($a) * $rr), [float]($cy + [Math]::Sin($a) * $rr))
    }
    $g.DrawPolygon($pen, [System.Drawing.PointF[]]$pts)
}
$g.FillEllipse([System.Drawing.Brushes]::White, [float]($cx - 5), [float]($cy - 5), 10, 10)
$g.Dispose()

$png = Join-Path $folder 'icon.png'
$bmp.Save($png, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()

# 3) Bygg icon.ico (PNG inbaddad, 256x256)
$bytes = [System.IO.File]::ReadAllBytes($png)
$ms = New-Object System.IO.MemoryStream
$bw = New-Object System.IO.BinaryWriter($ms)
$bw.Write([UInt16]0); $bw.Write([UInt16]1); $bw.Write([UInt16]1)
$bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0); $bw.Write([Byte]0)
$bw.Write([UInt16]1); $bw.Write([UInt16]32)
$bw.Write([UInt32]$bytes.Length); $bw.Write([UInt32]22)
$bw.Write($bytes); $bw.Flush()
$ico = Join-Path $folder 'icon.ico'
[System.IO.File]::WriteAllBytes($ico, $ms.ToArray())
$bw.Dispose(); $ms.Dispose()

# 4) Satt mappens egen ikon via desktop.ini (portabelt, relativ sokvag)
$ini = Join-Path $folder 'desktop.ini'
$content = "[.ShellClassInfo]`r`nIconResource=icon.ico,0`r`nIconFile=icon.ico`r`nIconIndex=0`r`n[ViewState]`r`nFolderType=Generic`r`n"
Set-Content -LiteralPath $ini -Value $content -Encoding Unicode
attrib +h +s "$ini"
attrib +r "$folder"

# 5) Genvag pa skrivbordet
$lnk = Join-Path $desktop ($name + '.lnk')
$ws  = New-Object -ComObject WScript.Shell
$sc  = $ws.CreateShortcut($lnk)
$sc.TargetPath       = (Join-Path $folder 'index.html')
$sc.WorkingDirectory = $folder
$sc.IconLocation     = "$ico,0"
$sc.Description       = "$name - startsida med open source-verktyg"
$sc.Save()

Write-Host ""
Write-Host "KLART!" -ForegroundColor Green
Write-Host ("Mapp: " + $folder)
Write-Host ("Genvag pa skrivbordet: " + $name + ".lnk")
Write-Host "Tips: tryck F5 pa skrivbordet om ikonen inte syns direkt."
