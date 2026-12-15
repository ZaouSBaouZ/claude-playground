# 🤺 AI Red Team USB — upplägg för en 32 GB-sticka

En orkestrerad, open source-baserad säkerhets- och AI-red-team-sticka: bootbar pentest-miljö + lokal AI + automatiserad recon + verktyg för att testa AI-system — allt på ~32 GB.

> ## ⚠️ Scope & tillstånd (läs först)
> Allt här är **endast** för:
> - system du **själv äger**,
> - mål du har **skriftligt tillstånd** att testa (pentest-uppdrag, bug bounty inom programmets regler),
> - **CTF**-tävlingar och medvetet sårbara **träningslabb**,
> - **forskning och lärande**.
>
> Att skanna, logga in på eller attackera system du inte äger eller har tillstånd till är **olagligt** i de flesta länder — även "bara för att testa". Definiera alltid din **scope** (exakt vilka domäner/IP) innan du kör något automatiserat, och håll dig innanför den. Den här stickan är ett *labb och verktygsbälte*, inte en pryl som ska riktas mot andra.

---

## 🧱 Lagren (så proffsen bygger det)

| Lager | Vad | Verktyg |
|---|---|---|
| 1. Boot | Starta flera system från samma USB | **Ventoy** |
| 2. OS | Hela pentest-verktygslådan, bootbar | **Kali Linux** / **Parrot OS** (live-ISO) |
| 3. Offline-AI | AI-assistent utan internet | **Ollama** + lokal modell |
| 4. Recon-automation | Kartlägg attackytan automatiskt | **Osmedeus** / **reNgine** → Subfinder · httpx · Katana · **Nuclei** |
| 5. AI red team | Testa/härda AI-system | **garak · PyRIT · promptfoo · PentestGPT** |
| 6. Data & labb | Ordlistor + mål att öva mot | **SecLists** + **Juice Shop** / **DVWA** |

---

## 💾 Steg 1 — Förbered stickan (Ventoy)

1. Hämta **Ventoy** → https://www.ventoy.net/
2. Installera Ventoy på USB-stickan (det skapar en bootpartition + en stor datapartition).
3. Datapartitionen blir **exFAT** automatiskt — bra, för då funkar filer över 4 GB och både Windows, macOS och Linux läser den.
4. Nu lägger du bara **ISO-filer** rakt på datapartitionen. Ventoy visar en bootmeny där du väljer vilken du startar.

## 🐧 Steg 2 — Lägg på ett bootbart OS

Kopiera en (eller båda) ISO till stickan:
- **Kali Linux** (live) — https://www.kali.org/ — ~4 GB (eller "Everything"-varianten ~9–10 GB)
- **Parrot Security OS** — https://parrotsec.org/ — ~5 GB

> Tips: kör "live" först. Vill du spara filer mellan omstarter kan Ventoy skapa en **persistence**-fil (se Ventoys dokumentation).

## 🤖 Steg 3 — Offline-AI (Ollama)

Installera inuti ditt live-OS (eller förbered en mapp på stickan):
1. **Ollama** → https://ollama.com/
2. Hämta en lokal modell, t.ex. en 7–13B-modell (~4–8 GB) för kod-/säkerhetsassistans utan internet:
   - `ollama pull llama3.1` (eller en annan modell du föredrar)
3. Nu har du en AI som kan förklara utdata, föreslå nästa steg och skriva skript — helt lokalt.

## 🧭 Steg 4 — Automatiserad recon (det "självgående")

Recon-ramverken kedjar ihop de snabba ProjectDiscovery-verktygen åt dig, **inom din scope**:

```
Subfinder   → hitta subdomäner
   ↓
httpx       → vilka svarar / tekniker
   ↓
Katana      → crawla sidorna
   ↓
Nuclei      → mallbaserad sårbarhetsskanning
```

- **Osmedeus** — https://github.com/j3ssie/osmedeus — orkestrerar hela kedjan i "flows".
- **reNgine** — https://github.com/yogeshojha/rengine — samma idé, med webb-gränssnitt och pipelines.
- **AutoRecon** — https://github.com/Tib3rius/AutoRecon — flertrådad recon som samlar resultaten.

> Lägg din **scope** (domäner/IP du får testa) i ramverkets konfiguration *innan* du startar. Inget körs utanför det du anger.

## 🤺 Steg 5 — AI red team (testa AI-system)

För att hitta brister i LLM-appar (jailbreaks, prompt-injection, dataläckor) — t.ex. på en app **du bygger eller har tillstånd att granska**:
- **garak** — https://github.com/NVIDIA/garak — sårbarhetsskanner för LLM:er
- **PyRIT** — https://github.com/Azure/PyRIT — Microsofts AI-red-team-ramverk
- **promptfoo** — https://github.com/promptfoo/promptfoo — testa/red-teama promptar & modeller
- **LLM Guard** — https://github.com/protectai/llm-guard — skyddslager (defensiv sida)
- **PentestGPT** — https://github.com/GreyDGL/PentestGPT — AI-copilot genom pentest-stegen

## 📚 Steg 6 — Data & övningslabb

- **SecLists** — https://github.com/danielmiessler/SecLists — ordlistor (~2 GB)
- **OWASP Juice Shop** — https://owasp.org/www-project-juice-shop/ — medvetet sårbar webbapp
- **DVWA** — https://github.com/digininja/DVWA — "Damn Vulnerable Web App"

Öva *alltid* mot dessa eller egna labb — aldrig mot främmande system.

---

## 📦 Ungefärlig platsbudget (~32 GB)

| Del | Storlek |
|---|---|
| Ventoy (bootdel) | ~liten |
| Kali "Everything"-ISO | ~10 GB |
| Parrot Security-ISO | ~5 GB |
| Ollama lokal modell | ~5–8 GB |
| SecLists | ~2 GB |
| Juice Shop / DVWA (ISO eller container) | ~1–2 GB |
| **Summa** | **~25–30 GB** ✅ |

Lämna lite marge för loggar och resultat.

---

## 🔁 Arbetsflödet i korthet

1. Boota Kali/Parrot från stickan.
2. Starta Ollama → din lokala AI-assistent är igång.
3. Lägg in din **godkända scope** i Osmedeus/reNgine.
4. Kör recon-flowet → verktygen kedjar sig själva och samlar fynd.
5. Låt AI-lagret (PentestGPT/Ollama) tolka fynden och föreslå nästa steg.
6. Testar du en AI-app? Kör garak/PyRIT/promptfoo mot den.
7. Dokumentera allt (det är halva pentesten).

---

## ⚖️ Etik & lag

- **Tillstånd först, alltid.** Muntligt räcker inte — ha det skriftligt.
- **Håll dig i din scope.** Automatisering gör det lätt att råka träffa fel mål — dubbelkolla.
- **Ingen data du inte får röra.** Exfiltrera inget, ändra inget i onödan.
- **Rapportera ansvarsfullt.** Hittar du en brist: meddela ägaren, ge dem tid att åtgärda.
- Osäker på om något är okej? Då är svaret nej tills du vet.

*Den här stickan gör dig till en bättre försvarare och en skickligare, laglig testare. Använd den så.*

---

*Byggd med open source-favoriter kurerade i Claude Playground (NÄT). Verktygen är gratis och öppna; ansvaret för hur de används är ditt.*
