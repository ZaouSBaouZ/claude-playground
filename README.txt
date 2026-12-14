NÄT — din startsida med kraftfulla gratis & open source-verktyg
================================================================

SÅ HÄR ANVÄNDER DU DEN
----------------------
Dubbelklicka på  index.html  så öppnas NÄT i din webbläsare. Klart.
Ingen installation, ingen server, inget konto.

FREEHUB / AI-LÄGE (VALFRITT)
----------------------------
Vill du använda FreeHub-arkitekten i Kombineraren med Claude (din egen
API-nyckel) måste NÄT köras via en liten lokal server i stället för att
bara dubbelklickas. Dubbelklicka då i stället på:

  Starta-NAT.cmd

NÄT öppnas då i webbläsaren på localhost, och ett litet fönster håller
servern igång. Lämna det öppet medan du använder NÄT, stäng det när du är
klar. Inget installeras — det drivs av PowerShell som redan finns i Windows.
Din nyckel sparas bara lokalt i webbläsaren.

Allt ANNAT i NÄT funkar lika bra genom att bara dubbelklicka index.html —
startskriptet behövs bara för Claude-läget i Kombineraren.

PORTABEL (USB-vänlig)
---------------------
Hela programmet ligger i den här mappen. Kopiera HELA mappen till en
USB-sticka eller en annan dator — dubbelklicka index.html där, så
fungerar den direkt.

Internet behövs INTE för att den ska funka. Med internet hämtas
sajternas riktiga loggor; utan internet visas i stället färgkodade
ikoner (en per kategori). Allt annat — sök, kategorier, betyg,
favoriter — fungerar offline.

VAD FILERNA ÄR
--------------
  index.html    Startar allt (öppna den här).
  styles.css    Designen (spindelnät, färger, layout).
  data.js       Själva listan med alla appar/verktyg.
  app.js        Logiken (ikoner, sök, betyg, favoriter).
  fuse.min.js   Sökmotorn (Fuse.js, open source).
  icon.svg      Flik-/app-ikonen (svart med vitt nät).

LÄGGA TILL EGNA VERKTYG
-----------------------
Öppna  data.js  i en texteditor och lägg till en rad i samma stil:

  {n:"Namn", d:"Kort beskrivning.", u:"https://lank.se/", c:"AI", e:"🤖", r:4.33},

  n = namn   d = beskrivning   u = länk   c = kategori
  e = emoji (reserv-ikon)   r = betyg 1–5 (t.ex. 4.33)

Spara och ladda om sidan — verktyget dyker upp direkt, och hamnar i
rätt kategori. Högst betyg (r) hamnar överst.

BRA ATT VETA
------------
- Favoriter sparas i den webbläsare du använder (klicka stjärnan i
  hörnet på en app). Byter du dator/webbläsare följer de inte med.
- Betygen är en uppskattning av popularitet — ändra fritt i data.js.
- Länkarna är inte garanterat testade; byt enkelt i data.js om någon
  slutat fungera.
