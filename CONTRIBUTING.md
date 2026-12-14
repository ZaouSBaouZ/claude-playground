# Bidra till NÄT

Tack för att du vill hjälpa till! NÄT lever av bra verktyg och smarta kombinationer. Allt är ren HTML/CSS/JS – inga byggsteg, inga beroenden att installera.

## Snabbstart för utvecklare

1. Klona mappen.
2. Öppna `index.html` i en webbläsare.
3. Ändra `data.js`, `recipes.js`, `app.js` eller `styles.css` och ladda om sidan.

## Lägg till ett verktyg

Redigera `data.js` och lägg raden i rätt kategori under `window.TOOLS = [`:

```js
{n:"Namn", d:"Kort beskrivning.", u:"https://lank.se/", c:"AI", e:"🤖", r:4.5},
```

Checklista:
- [ ] `u` är en **https**-länk som fungerar.
- [ ] `c` är en kategori som redan finns i `window.CAT_ICONS` (eller lägg till en ny där).
- [ ] `d` är kort och konkret (en mening).
- [ ] Verktyget är **gratis och lagligt** (open source eller en fri tjänst).

## Lägg till ett recept (kombineraren)

Redigera `recipes.js`:

```js
{parts:["Verktyg A","Verktyg B"], name:"Vad det blir", e:"✨",
 d:"En mening om resultatet.", how:"Hur delarna kopplas ihop.",
 need:"Vad du behöver.", diff:"Lätt|Medel|Svår", time:"~1 h"},
```

- `parts` måste matcha **exakta** `n`-namn i `data.js`.
- Beskriv *hur* delarna faktiskt hänger ihop – det är hela poängen.

## Vad vi INTE tar in

För att hålla NÄT rent och lagligt:

- ❌ Piratresurser, warez, cracks/keygens, kringgående av betalväggar/DRM/licenser.
- ❌ Skadlig kod eller verktyg vars syfte är att skada andras system olagligt.
- ❌ Dark web-marknadsplatser, stalkerware, bedrägeri.
- ❌ Inbyggda API-nycklar eller "gratisrotationer" för att kringgå tjänsters gränser.

Lagliga säkerhetsverktyg för **auktoriserad** användning (pentest, CTF, forensik) är välkomna.

## Stil

- Håll det litet och läsbart. Vanlig JS före ramverk.
- Testa att sidan laddar utan fel i webbläsarens konsol innan du skickar in.
- En ändring = ett tydligt syfte.

## Rapportera en trasig länk

Öppna ett issue med verktygets namn och vad som hänt, så byter vi ut eller tar bort det.
