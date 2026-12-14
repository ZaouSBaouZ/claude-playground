# Claude Playground

![Claude Playground](banner.svg)

**En kreativ open source-lekplats för nybörjare – brainstorma, upptäck communityns bästa gratisverktyg och bygg något eget.**

> **Inofficiellt projekt.** Claude Playground är inte skapat, godkänt eller sponsrat av Anthropic och är inte affilierat med dem. Namnet syftar bara på att du kan koppla in **din egen** Claude-nyckel i det valfria AI-läget.

Claude Playground är en snabb, offline-vänlig startsida som samlar **660+ fria/öppna verktyg** i **38 kategorier** och breda **"världar"**. Allt ligger i en enda mapp – dubbelklicka `index.html` så är du igång. Ingen installation, inga konton, ingen server.

> Byggd för nybörjare: stora tydliga ingångar, sökmotor som tål stavfel, och en lekfull **kombinerare** som visar vad verktygen kan bli *tillsammans* – så du enkelt hänger med i vad open source-communityn gör.

---

## ✨ Höjdpunkter

- **Världar** (breda ingångar) → klicka in → kategorier → verktyg. Inget "OSINT"-krångel innan man förstår vad det är.
- **Sök med stavfelstolerans** (Fuse.js) över alla verktyg – matchar på vad verktyget *gör* (signatur-nyckelord), inte bara namnet.
- **Betyg & ranking** – flaggskeppen ligger överst.
- **Favoriter** – klicka stjärnan i hörnet (sparas i din webbläsare).
- **🧪 Kombineraren (Doodle God-läge)** – dra ihop två verktyg → *Blupp!* → se vad kombon kan bli. 45 färdiga recept + en kreativ ritning för alla andra par.
- **🕸️ Zoombar nätkarta** – alla verktyg som noder i ett spindelnät; släpp ett på ett annat för att kombinera.
- **💬 FreeHub-assistent (valfritt AI-läge)** – koppla in **din egen** Claude-nyckel (eller en lokal/OpenAI-kompatibel modell) och be den plocka ihop verktyg till konkreta planer.
- **🧠 Din hjärna** – spara bra kombinationer lokalt och exportera dem som `.md`.
- **Svart tema med vitt spindelnät** + ett mörkt, Omarchy-inspirerat läge.
- **Portabel** – kopiera mappen till ett USB-minne och kör på vilken dator som helst.

---

## 🚀 Kom igång

1. Ladda ner / klona mappen.
2. Dubbelklicka **`index.html`**.
3. Klart. Allt fungerar offline (loggorna hämtas från webben när du är uppkopplad; annars visas färgkodade ikoner).

### Vill du använda AI-läget (FreeHub)?
Starta en liten lokal server så webbläsaren kan nå Claude:

```powershell
powershell -ExecutionPolicy Bypass -File ".\nat-server.ps1"
```

Öppna sedan **💬**, klicka **⚙ Agent** och klistra in din egen Claude-nyckel (lagras bara lokalt).

### Windows: mappikon + genväg (valfritt)
Kör en gång för en svart mappikon med vitt spindelnät och en genväg på skrivbordet:

```powershell
powershell -ExecutionPolicy Bypass -File ".\NAT-setup.ps1"
```

---

## 🧩 Så är det byggt

En enda mapp, inga beroenden att installera:

```
├── index.html      Skalet (laddar delarna i tur och ordning)
├── styles.css      Designen (svart tema, vitt spindelnät, layout)
├── data.js         Verktygen: window.TOOLS + window.CAT_ICONS
├── recipes.js      Kombinerarens recept: window.RECIPES
├── app.js          Logiken (världar, sök, betyg, favoriter, kombinerare, nätkarta, FreeHub)
├── fuse.min.js     Sökmotorn (Fuse.js, medföljer)
├── nat-server.ps1  Liten lokal server (för AI-läget)
├── banner.svg      Bild till denna README
├── icon.svg        Flik-ikon
└── NAT-setup.ps1   Windows: mappikon + genväg (valfritt)
```

Delarna byggs ihop i `index.html`: **sökmotor → data → recept → logik**.

---

## ➕ Lägg till ett verktyg

Öppna `data.js`, hitta `window.TOOLS = [` och lägg till en rad i rätt kategori:

```js
{n:"Namn", d:"Kort beskrivning.", u:"https://lank.se/", c:"AI", e:"🤖", r:4.5, k:"vad det unikt gör"},
```

| Fält | Betyder |
|------|---------|
| `n` | Namn |
| `d` | Kort beskrivning |
| `u` | Länk (https) |
| `c` | Kategori (måste finnas i `window.CAT_ICONS`) |
| `e` | Emoji-reserv om ingen logo hittas |
| `r` | Betyg 1–5 (redigerbart) |
| `k` | Signatur-nyckelord (vad verktyget unikt gör) – valfritt, förbättrar sök |

Spara och ladda om sidan.

## 🧪 Lägg till ett recept (kombineraren)

Öppna `recipes.js` och lägg till:

```js
{parts:["Verktyg A","Verktyg B"], name:"Vad det blir", e:"✨",
 d:"En mening om resultatet.", how:"Hur delarna kopplas ihop.",
 need:"Vad du behöver.", diff:"Medel", time:"~1 h"},
```

`parts` måste matcha exakta `n`-namn i `data.js`.

---

## 💬 AI-läget (valfritt)

I 🧪 Kombinera eller via **💬**-knappen: öppna **⚙ Agent** och klistra in **din egen** API-nyckel. Den lagras **bara lokalt** i din webbläsare (`localStorage`) och skickas bara till din egen leverantör (Claude, eller en OpenAI-kompatibel/lokal endpoint som Ollama, LM Studio, OpenRouter). Claude Playground innehåller **inga inbyggda nycklar** och gör inget för att kringgå tjänsters gränser.

---

## ⚠️ Ärligt om innehållet

- **Länkarna live-testas med jämna mellanrum**, men någon enstaka kan ha flyttat. Rapportera gärna.
- **Betygen är redaktionella uppskattningar**, inte en officiell popularitetsmätning.
- AI-läget är **valfritt** och kräver din egen nyckel + internet.
- Claude Playground samlar endast **lagliga, offentliga, fria** verktyg. Inga piratresurser, inget skadligt, ingen hjälp att kringgå licenser eller gränser.
- **Inte affilierat med Anthropic.** "Claude" i namnet avser att du kan använda din egen Claude-nyckel – inget annat.

---

## 🤝 Bidra

Se [CONTRIBUTING.md](CONTRIBUTING.md). Nya verktyg, recept, översättningar och teman är välkomna.

## 📄 Licens

[MIT](LICENSE) – fri att använda, ändra och dela.
