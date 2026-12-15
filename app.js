// NÄT – logiken. Tvånivåers-navigering (världar -> kategorier -> verktyg) + Kombinerare (sandlåda).
// Tema via CSS. Flaggskepp, betyg, favoriter, sök (Fuse.js), scroll-till-sektion,
// slumpa-knapp, kosmetiskt ljus/mörkt läge, spindelnät och Doodle God-mixer med valfritt AI-läge.
(function () {
  "use strict";

  const TOOLS = window.TOOLS || [];
  const CAT_ICONS = window.CAT_ICONS || {};
  const RECIPES = window.RECIPES || [];

  // --- Egna/AI-tillagda verktyg (sparas lokalt, slås ihop vid start så de syns överallt) ---
  const USER_TOOLS_KEY = "nat_usertools";
  function loadUserTools() { try { return JSON.parse(localStorage.getItem(USER_TOOLS_KEY) || "[]"); } catch (e) { return []; } }
  (function mergeUserTools() { loadUserTools().forEach(function (t) { if (t && t.u && !TOOLS.some(function (x) { return x.u === t.u; })) TOOLS.push(t); }); })();

  const RED_SETS = [
    ["#e23b2e", "#a81f16"], ["#f2b705", "#c98f00"], ["#2a9d8f", "#1b6f64"],
    ["#2b59c3", "#1b3c8c"], ["#e07a21", "#b45a0e"], ["#6a4bb0", "#47307d"],
    ["#3aa655", "#246b37"], ["#d94f8a", "#a82e63"], ["#19a0c4", "#136b85"]
  ];
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  const colorOf = (c) => RED_SETS[hash(c) % RED_SETS.length];
  const slug = (s) => "sec-" + hash(s).toString(36);

  const grid = document.getElementById("grid");
  const worldsEl = document.getElementById("worlds");
  const blurbEl = document.getElementById("worldblurb");
  const catsEl = document.getElementById("cats");
  const countEl = document.getElementById("count");
  const search = document.getElementById("search");
  const web = document.getElementById("web");

  const CAT_ORDER = [...new Set(TOOLS.map((t) => t.c))];
  const byUrl = {}; TOOLS.forEach((t) => (byUrl[t.u] = t));

  const WORLDS = [
    { key: "Börja här", icon: "🚀", blurb: "Det allra bästa – perfekt om du är ny. Klicka dig vidare till en värld nedan.", cats: ["__flagship__"] },
    { key: "AI & automation", icon: "🤖", blurb: "Låt datorn göra jobbet: AI-verktyg, AI-agenter och automation.", cats: ["AI", "Claude & AI", "AI-agenter", "Automation"] },
    { key: "Skapa", icon: "🎨", blurb: "Verkstaden för bild, video, musik, 3D, webbdesign och spel.", cats: ["Design", "3D & CAD", "Media", "Media-hämtning", "Gratis resurser", "Webb-UI", "Spel", "Coola sajter", "Fritt & public domain"] },
    { key: "Säkerhet & integritet", icon: "🔒", blurb: "Skydda dig – och lär dig hacking lagligt i träningslabb.", cats: ["OSINT", "Säkerhet", "Red Team", "AI red team", "Hacking-labb", "Integritet", "Webbläsare"] },
    { key: "Bygga & koda", icon: "🖥️", blurb: "Programmera och bygg egna projekt: kod, terminal, dev-verktyg, motorer och optimering.", cats: ["Kod", "Terminal & CLI", "Dev tools", "GitHub-stjärnor", "Motorer", "Optimering", "Paket & installation"] },
    { key: "Äg din data", icon: "🏠", blurb: "Kör egna tjänster och moln i stället för hos ett företag.", cats: ["Självhostat", "Gratis moln", "Ekosystem"] },
    { key: "Lära & veta", icon: "📚", blurb: "Kunskap, vetenskap, kartor, dokument och dolda pärlor.", cats: ["Lärande", "Vetenskap", "Sök", "Kartor", "Community", "Dokument", "Ekonomi", "Dolda pärlor"] },
    { key: "Hitta nytt", icon: "🧭", blurb: "Vad är hett just nu? Levande flöden så du aldrig halkar efter.", cats: ["Hitta verktyg"] },
    { key: "Kombinera", icon: "🧪", blurb: "Sandlådan: dra ihop två verktyg och se vad de kan bli tillsammans. Blupp!", cats: ["__combine__"] },
    { key: "Favoriter", icon: "⭐", blurb: "Dina sparade favoriter – klicka stjärnan i hörnet på en app för att spara.", cats: ["__favs__"] }
  ];

  const worldByCat = {};
  WORLDS.forEach((w) => w.cats.forEach((c) => { if (c.indexOf("__") !== 0) worldByCat[c] = w.key; }));
  const fallbackWorld = WORLDS.find((w) => w.key === "Lära & veta");
  CAT_ORDER.forEach((c) => { if (!worldByCat[c]) { worldByCat[c] = fallbackWorld.key; fallbackWorld.cats.push(c); } });

  let activeWorld = "Börja här";
  let query = "";
  let webView = false;
  let kbIndex = -1;

  // --- Favoriter ---
  const FAV_KEY = "nat_favs";
  let favs = (function () { try { return JSON.parse(localStorage.getItem(FAV_KEY) || "[]"); } catch (e) { return []; } })();
  const isFav = (t) => favs.indexOf(t.u) >= 0;
  function toggleFav(t) { const i = favs.indexOf(t.u); if (i >= 0) favs.splice(i, 1); else favs.push(t.u); try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch (e) {} }

  // --- Nyligen använda ---
  const RECENT_KEY = "nat_recent";
  let recent = (function () { try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch (e) { return []; } })();
  function recordRecent(url) { recent = [url].concat(recent.filter((u) => u !== url)).slice(0, 12); try { localStorage.setItem(RECENT_KEY, JSON.stringify(recent)); } catch (e) {} }
  function recentTools() { return recent.map((u) => TOOLS.find((t) => t.u === u)).filter(Boolean); }

  // --- Hjärnan (one-map): sparade/upptäckta kombinationer, växer över tid ---
  const BRAIN_KEY = "nat_brain";
  let brain = (function () { try { return JSON.parse(localStorage.getItem(BRAIN_KEY) || "[]"); } catch (e) { return []; } })();
  const inBrain = (name) => brain.some((b) => b.name === name);
  function saveToBrain(r) { if (inBrain(r.name)) return false; brain.push({ name: r.name, parts: r.parts || [], d: r.d || "", how: r.how || "", ts: Date.now() }); try { localStorage.setItem(BRAIN_KEY, JSON.stringify(brain)); } catch (e) {} return true; }

  // --- AI-läge (valfritt, din egen nyckel, lagras bara lokalt) ---
  const AI_KEY = "nat_aikey", AI_URL = "nat_aiurl", AI_MODEL = "nat_aimodel", AI_PROVIDER = "nat_aiprovider";
  const getLS = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const setLS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let aiOn = false;

  // --- Sök (Fuse.js) ---
  const fuse = new Fuse(TOOLS, { includeScore: true, threshold: 0.4, ignoreLocation: true, minMatchCharLength: 2, keys: [{ name: "n", weight: 0.6 }, { name: "k", weight: 0.3 }, { name: "d", weight: 0.2 }, { name: "c", weight: 0.1 }] });
  const sortByRank = (list) => list.sort((a, b) => (b.r || 0) - (a.r || 0) || a.n.localeCompare(b.n, "sv"));

  // --- Världsknappar (nivå 1) ---
  function setActiveWorld(key) { [...worldsEl.children].forEach((b) => b.classList.remove("active")); const hit = [...worldsEl.children].find((b) => b.dataset && b.dataset.world === key); if (hit) hit.classList.add("active"); }
  WORLDS.forEach((w) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "world" + (w.key === activeWorld ? " active" : ""); b.dataset.world = w.key;
    const ic = document.createElement("span"); ic.className = "wico"; ic.textContent = w.icon;
    const lb = document.createElement("span"); lb.className = "wlabel"; lb.textContent = w.key;
    b.appendChild(ic); b.appendChild(lb); b.onclick = () => selectWorld(w.key); worldsEl.appendChild(b);
  });

  function buildSubChips(worldKey) {
    catsEl.innerHTML = "";
    const w = WORLDS.find((x) => x.key === worldKey);
    if (!w || w.cats.some((c) => c.indexOf("__") === 0)) return;
    CAT_ORDER.forEach((cat) => {
      if (worldByCat[cat] !== worldKey || !TOOLS.some((t) => t.c === cat)) return;
      const chip = document.createElement("div"); chip.className = "chip"; chip.dataset.cat = cat;
      chip.textContent = (CAT_ICONS[cat] || "•") + "  " + cat;
      chip.onclick = () => { const sec = document.getElementById(slug(cat)); if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: "smooth", block: "start" }); };
      catsEl.appendChild(chip);
    });
  }

  function selectWorld(key) {
    activeWorld = key; query = ""; if (search) search.value = ""; webView = false;
    const mb = search && search.parentNode && search.parentNode.querySelector(".mapbtn"); if (mb) mb.classList.remove("on");
    setActiveWorld(key);
    const w = WORLDS.find((x) => x.key === key); if (blurbEl) blurbEl.textContent = w ? w.blurb : "";
    buildSubChips(key); render(); window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // --- Slumpa-knapp (öppnar en slumpmässig app) ---
  (function addRandom() {
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "randbtn"; btn.title = "Öppna en slumpmässig app"; btn.textContent = "🎲";
    btn.onclick = () => { const t = TOOLS[Math.floor(Math.random() * TOOLS.length)]; if (t) window.open(t.u, "_blank", "noopener,noreferrer"); };
    search.parentNode.appendChild(btn);
  })();

  // --- Tema-knapp ---
  (function addTheme() {
    const THEME_KEY = "nat_theme"; const root = document.documentElement;
    let saved = null; try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    const apply = (dark) => { if (root.classList) { if (dark) root.classList.add("dark"); else root.classList.remove("dark"); } };
    let isDark = saved === "dark"; apply(isDark);
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "themebtn";
    const paint = () => { btn.textContent = isDark ? "☀️" : "🌙"; btn.title = isDark ? "Byt till ljust läge" : "Byt till mörkt läge"; }; paint();
    btn.onclick = () => { isDark = !isDark; apply(isDark); paint(); try { localStorage.setItem(THEME_KEY, isDark ? "dark" : "light"); } catch (e) {} };
    search.parentNode.appendChild(btn);
  })();

  // --- Nätkarta-knapp (växla zoombar spindelnäts-vy) ---
  (function addMapToggle() {
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "mapbtn"; btn.title = "Visa nätkartan"; btn.textContent = "🕸️";
    btn.onclick = () => { webView = !webView; btn.classList.toggle("on", webView); if (webView) { query = ""; if (search) search.value = ""; } render(); window.scrollTo({ top: 0, behavior: "smooth" }); };
    search.parentNode.appendChild(btn);
  })();

  // --- Galaxy-knapp (öppnar den fristående fysik-vyn galaxy.html) ---
  (function addGalaxy() {
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "mapbtn galaxybtn"; btn.title = "Öppna Galaxy — levande karta över alla verktyg"; btn.textContent = "🌌";
    btn.onclick = () => { location.href = "galaxy.html"; };
    search.parentNode.appendChild(btn);
  })();

  // --- Stack Builder-knapp (öppnar builder.html: bygg ett system lager för lager) ---
  (function addBuilder() {
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "mapbtn builderbtn"; btn.title = "Stack Builder — bygg ett system utåt från kärnan"; btn.textContent = "🧱";
    btn.onclick = () => { location.href = "builder.html"; };
    search.parentNode.appendChild(btn);
  })();

  // --- Exponerings-skolan-knapp (öppnar Exponering-skolan.html: lär dig de farligaste exponeringarna) ---
  (function addExposure() {
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "mapbtn exposurebtn"; btn.title = "Exponerings-skolan — lär dig de farligaste exponeringarna (nybörjarvänligt)"; btn.textContent = "⚠️";
    btn.onclick = () => { location.href = "Exponering-skolan.html"; };
    search.parentNode.appendChild(btn);
  })();

  // --- App-kort ---
  function iconEl(t) {
    const box = document.createElement("div"); box.className = "appicon";
    const col = colorOf(t.c); box.style.setProperty("--c1", col[0]); box.style.setProperty("--c2", col[1]);
    const favBtn = document.createElement("button"); favBtn.type = "button"; favBtn.className = "fav" + (isFav(t) ? " on" : "");
    favBtn.textContent = isFav(t) ? "★" : "☆"; favBtn.title = "Lägg till i favoriter"; favBtn.setAttribute("aria-label", "Favorit");
    favBtn.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); toggleFav(t); render(); };
    const showFallback = () => { box.innerHTML = ""; const s = document.createElement("span"); s.className = "fallback"; s.textContent = t.e; box.appendChild(s); box.appendChild(favBtn); };
    let host = ""; try { host = new URL(t.u).hostname; } catch (e) {}
    if (host) { const chip = document.createElement("div"); chip.className = "logo"; const img = document.createElement("img"); img.src = "https://icons.duckduckgo.com/ip3/" + host + ".ico"; img.alt = ""; img.loading = "lazy"; img.onerror = showFallback; chip.appendChild(img); box.appendChild(chip); }
    else { const s = document.createElement("span"); s.className = "fallback"; s.textContent = t.e; box.appendChild(s); }
    box.appendChild(favBtn); return box;
  }
  function starsEl(r) {
    const val = typeof r === "number" ? r : 4; const wrap = document.createElement("div"); wrap.className = "rating"; wrap.title = (Math.round(val * 100) / 100) + " av 5 (uppskattning)";
    const bg = document.createElement("span"); bg.className = "bg"; bg.textContent = "★★★★★"; const fg = document.createElement("span"); fg.className = "fg"; fg.textContent = "★★★★★"; fg.style.width = Math.max(0, Math.min(100, (val / 5) * 100)) + "%";
    wrap.appendChild(bg); wrap.appendChild(fg); return wrap;
  }
  function appCard(t) {
    const a = document.createElement("a"); a.className = "app"; a.href = t.u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.title = t.n + " — " + t.d;
    const col = colorOf(t.c); a.style.setProperty("--c1", col[0]); a.style.setProperty("--c2", col[1]);
    a.appendChild(iconEl(t));
    const label = document.createElement("div"); label.className = "applabel"; label.textContent = t.n; a.appendChild(label);
    const desc = document.createElement("div"); desc.className = "appdesc"; desc.textContent = t.d; a.appendChild(desc);
    a.addEventListener("click", () => recordRecent(t.u));
    a.appendChild(starsEl(t.r)); return a;
  }
  function sectionEl(cat, items, id, icon) {
    const sec = document.createElement("section"); sec.className = "section"; if (id) sec.id = id;
    const head = document.createElement("div"); head.className = "sechead";
    const ic = document.createElement("span"); ic.className = "secico"; ic.textContent = icon || CAT_ICONS[cat] || "•";
    const tt = document.createElement("span"); tt.className = "sectitle"; tt.textContent = cat;
    const cnt = document.createElement("span"); cnt.className = "seccount"; cnt.textContent = items.length;
    head.appendChild(ic); head.appendChild(tt); head.appendChild(cnt); sec.appendChild(head);
    const row = document.createElement("div"); row.className = "row"; items.forEach((t) => row.appendChild(appCard(t))); sec.appendChild(row); return sec;
  }
  function emptyMsg(msg) { grid.innerHTML = '<div class="empty">' + msg + "</div>"; countEl.textContent = ""; }

  function renderSearch() {
    const list = fuse.search(query.trim()).map((r) => r.item); grid.className = "grid flat"; grid.innerHTML = "";
    if (!list.length) {
      const q = query.trim(); grid.className = "grid flat"; grid.innerHTML = "";
      const box = document.createElement("div"); box.className = "empty";
      box.appendChild(document.createTextNode('Inga träffar i biblioteket för "' + q + '". '));
      box.appendChild(document.createElement("br"));
      const a = document.createElement("a"); a.className = "webfallback"; a.href = "https://duckduckgo.com/?q=" + encodeURIComponent(q + " open source"); a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = '🔎 Sök på webben efter "' + q + '"';
      box.appendChild(a); grid.appendChild(box); countEl.textContent = ""; return;
    }
    countEl.textContent = list.length + " träffar totalt";
    const row = document.createElement("div"); row.className = "row"; list.forEach((t) => row.appendChild(appCard(t))); grid.appendChild(row);
  }

  function renderWorld() {
    const w = WORLDS.find((x) => x.key === activeWorld) || WORLDS[0]; grid.className = "grid grouped"; grid.innerHTML = "";
    if (w.cats.indexOf("__favs__") >= 0) {
      const favTools = sortByRank(TOOLS.filter(isFav));
      if (!favTools.length) return emptyMsg("Inga favoriter än — klicka stjärnan i hörnet på en app.");
      grid.appendChild(sectionEl("⭐ Favoriter", favTools, null, "⭐")); countEl.textContent = favTools.length + " favoriter"; return;
    }
    if (w.cats.indexOf("__flagship__") >= 0) {
      const rec = recentTools();
      if (rec.length) grid.appendChild(sectionEl("🕘 Nyligen använda", rec.slice(0, 12), "sec-recent", "🕘"));
      const flags = sortByRank(TOOLS.filter((t) => (t.r || 0) >= 5)).slice(0, 24);
      grid.appendChild(sectionEl("⭐ Flaggskepp", flags, "sec-flagship", "⭐")); countEl.textContent = flags.length + " flaggskepp — välj en värld ovan för mer"; return;
    }
    let total = 0;
    CAT_ORDER.forEach((cat) => { if (worldByCat[cat] !== w.key) return; const items = sortByRank(TOOLS.filter((t) => t.c === cat)); if (!items.length) return; total += items.length; grid.appendChild(sectionEl(cat, items, slug(cat))); });
    countEl.textContent = total + " appar i " + w.key;
  }

  // ===================== KOMBINERAREN (sandlådan) =====================
  let mix = [];
  let elLabResult = null, elColl = null, elCollCount = null;
  const CAP = { "AI": "AI-förmåga", "AI-agenter": "autonoma agenter", "Självhostat": "egna tjänster", "Integritet": "integritetsskydd", "Red Team": "säkerhetstest", "Design": "design", "Media": "media", "Kod": "kod", "Automation": "automation", "Gratis moln": "molnlagring", "Dev tools": "utvecklarkraft", "Motorer": "råa prestandan", "Optimering": "finslipning", "Terminal & CLI": "kommandokraft", "Fritt & public domain": "fritt material", "Paket & installation": "enkel installation", "Ekosystem": "ihopkopplade system" };
  const cap = (c) => CAP[c] || c.toLowerCase();
  const hashStr = (s) => { let h = 0; for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) >>> 0; } return h; };
  const PERSONAS = [
    { e: "🛠️", n: "Systembyggaren", t: "ser helheten och kopplar ihop delar till en robust maskin" },
    { e: "🎨", n: "Den kreativa visionären", t: "jagar den oväntade idén och det som får folk att säga wow" },
    { e: "🥷", n: "Minimalist-hackaren", t: "gör mesta möjliga med minsta möjliga, elegant och snålt" },
    { e: "🔬", n: "Forskaren", t: "vill förstå på djupet och bygga något ingen gjort förut" },
    { e: "🚀", n: "Moonshot-ingenjören", t: "tänker stort och bygger för framtiden" },
    { e: "🧪", n: "Doodle-God-alkemisten", t: "blandar delar tills det oväntat klickar till något helt nytt" },
    { e: "⚡", n: "Automations-fantasten", t: "låter maskiner göra det tråkiga så du bara ser resultatet" },
    { e: "🕵️", n: "Open source-detektiven", t: "gräver fram den perfekta dolda pärlan för just ditt problem" }
  ];
  const pickPersona = (sel) => PERSONAS[hashStr(sel.map((t) => t.n).join("|")) % PERSONAS.length];
  const roleOf = (n) => { const t = TOOLS.find((x) => x.n === n); return t ? (t.k || cap(t.c)) : "en byggsten"; };
  function buildSteps(parts) {
    if (parts.length < 2) return ["Sätt upp " + (parts[0] || "verktyget") + ".", "Kör och utforska vad det kan."];
    return [
      "Installera och öppna " + parts.join(" och ") + ".",
      "Låt " + parts[0] + " producera utdata och mata in den i " + parts.slice(1).join(" och ") + ".",
      "Koppla ihop dem via fil, API eller ett litet skript så de pratar med varandra.",
      "Kör, mät resultatet och förfina tills det känns magiskt.",
      "Gör det till ditt: egen design, automation och ett namn du gillar."
    ];
  }
  const superOf = (sel) => "AI:n kan koppla ihop " + sel.map((t) => t.n).join(" + ") + " snabbare än en människa, hitta mönster i hur de passar och automatisera det tråkiga — du styr visionen.";

  function addToMix(t) { if (!t || mix.some((m) => m.u === t.u)) return; if (mix.length >= 5) return; mix.push(t); renderCombiner(); }
  function removeFromMix(u) { mix = mix.filter((m) => m.u !== u); renderCombiner(); }

  function findRecipe(sel) {
    const set = new Set(sel.map((t) => t.n)); let best = null;
    RECIPES.forEach((r) => { if (r.parts.every((p) => set.has(p))) { if (!best || r.parts.length > best.parts.length) best = r; } });
    return best;
  }
  function blueprintFromRecipe(r, sel) {
    return { e: r.e || "✨", title: r.name, idea: false, parts: r.parts, persona: pickPersona(sel), vision: r.d, components: r.parts.map((n) => ({ n: n, role: roleOf(n) })), flow: r.how, steps: buildSteps(r.parts), superpower: superOf(sel), need: r.need, diff: r.diff, time: r.time };
  }
  function blueprintIdea(sel) {
    const names = sel.map((t) => t.n);
    const uniqCaps = sel.map((t) => cap(t.c)).filter((v, i, a) => a.indexOf(v) === i);
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    const persona = pick(PERSONAS);
    const hub = pick(names), rest = names.filter((n) => n !== hub);
    const visions = [
      "Ett hopkok av " + uniqCaps.join(" + ") + " — en ny sak byggd av beprövade delar.",
      "Tänk om " + names.join(" och ") + " vore EN produkt? Det här är den.",
      "En oväntad hybrid: " + uniqCaps.join(" möter ") + ", hopkopplad till något eget.",
      names.join(" × ") + " som ett litet ekosystem där delarna förstärker varandra."
    ];
    const flows = [
      "Låt " + hub + " vara navet och mata in/ut mot " + (rest.join(", ") || "resten") + ", så varje del gör det den är bäst på.",
      "Kedja dem: " + names.join(" → ") + ". Utdata från en blir indata till nästa.",
      "Kör " + hub + " i mitten och låt " + (rest.join(" och ") || "de andra") + " vara moduler du kopplar på och av.",
      "Bygg ett litet lim-skript som får " + names.join(", ") + " att prata samma språk (fil, API eller webhook)."
    ];
    const supers = [
      superOf(sel),
      "Kombon gör något ingen enskild app gör — värdet sitter i kopplingen, inte i delarna.",
      "Allt är gratis och öppet, så du äger hela stacken och kan skruva på varje del.",
      "Du remixar beprövade verktyg till något nytt — snabbare, billigare och helt ditt."
    ];
    return { e: pick(["✨", "💡", "🧩", "⚡", "🔮"]), title: "Idé: " + names.join(" × "), idea: true, parts: names, persona: persona, vision: pick(visions), components: sel.map((t) => ({ n: t.n, role: t.k || cap(t.c) })), flow: pick(flows), steps: buildSteps(names), superpower: pick(supers), need: "Lite experimentlusta — testa och se vart det bär.", diff: pick(["Lätt", "Medel", "Svår"]), time: pick(["~1 h", "en kväll", "en helg"]) };
  }

  function resultCard(bp) {
    const card = document.createElement("div"); card.className = "result" + (bp.idea ? " idea" : "");
    const h = document.createElement("div"); h.className = "resulthead";
    const e = document.createElement("span"); e.className = "resultico"; e.textContent = bp.e || "✨";
    const n = document.createElement("span"); n.className = "resultname"; n.textContent = bp.title;
    h.appendChild(e); h.appendChild(n); card.appendChild(h);
    if (bp.persona) { const p = document.createElement("div"); p.className = "persona"; p.textContent = bp.persona.e + " " + bp.persona.n + " — " + bp.persona.t + ":"; card.appendChild(p); }
    if (bp.idea) { const tag = document.createElement("div"); tag.className = "ideatag"; tag.textContent = "Kreativ ritning — forma den själv!"; card.appendChild(tag); }
    const sect = (label, text) => { if (!text) return; const d = document.createElement("div"); d.className = "bpsec"; const b = document.createElement("b"); b.textContent = label; const pp = document.createElement("div"); pp.textContent = text; d.appendChild(b); d.appendChild(pp); card.appendChild(d); };
    sect("🎯 Vision", bp.vision);
    if (bp.components && bp.components.length) { const d = document.createElement("div"); d.className = "bpsec"; const b = document.createElement("b"); b.textContent = "🧱 Byggstenar"; d.appendChild(b); const ul = document.createElement("ul"); ul.className = "bplist"; bp.components.forEach((c) => { const li = document.createElement("li"); li.textContent = c.n + " — " + c.role; ul.appendChild(li); }); d.appendChild(ul); card.appendChild(d); }
    sect("🔗 Arkitektur & dataflöde", bp.flow);
    if (bp.steps && bp.steps.length) { const d = document.createElement("div"); d.className = "bpsec"; const b = document.createElement("b"); b.textContent = "🧭 Bygg-steg"; d.appendChild(b); const ol = document.createElement("ol"); ol.className = "bpsteps"; bp.steps.forEach((s) => { const li = document.createElement("li"); li.textContent = s; ol.appendChild(li); }); d.appendChild(ol); card.appendChild(d); }
    sect("⚡ Superkraft", bp.superpower);
    const meta = document.createElement("div"); meta.className = "resultmeta";
    [["🧰 Du behöver", bp.need], ["📊 Nivå", (bp.diff || "?") + " · " + (bp.time || "?")]].forEach(([k, v]) => {
      if (!v) return; const row = document.createElement("div"); row.className = "mrow"; const kk = document.createElement("b"); kk.textContent = k + ": "; row.appendChild(kk); row.appendChild(document.createTextNode(v)); meta.appendChild(row);
    });
    card.appendChild(meta);
    const ing = document.createElement("div"); ing.className = "ingredients";
    (bp.parts || []).forEach((nm) => { const t = TOOLS.find((x) => x.n === nm); if (!t) return; const a = document.createElement("a"); a.className = "ingchip"; a.href = t.u; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "↗ " + nm; ing.appendChild(a); });
    if (ing.children.length) card.appendChild(ing);
    const save = document.createElement("button"); save.type = "button"; save.className = "savebrain";
    const rec = { name: bp.title, parts: bp.parts, d: bp.vision, how: bp.flow };
    const refresh = () => { save.textContent = inBrain(bp.title) ? "✔ I hjärnan" : "⭐ Spara i hjärnan"; save.disabled = inBrain(bp.title); };
    refresh(); save.onclick = () => { if (saveToBrain(rec)) { updateColl(); refresh(); } }; card.appendChild(save);
    return card;
  }

  function revealLab() {
    if (!elLabResult) return;
    try { elLabResult.scrollIntoView({ behavior: "smooth", block: "center" }); } catch (e) { try { elLabResult.scrollIntoView(); } catch (e2) {} }
    elLabResult.classList.remove("flash"); void elLabResult.offsetWidth; elLabResult.classList.add("flash");
  }

  function doBlupp() {
    if (!elLabResult) return;
    if (mix.length < 2) { elLabResult.innerHTML = '<div class="labhint">Lägg minst två verktyg i mixern – dra dem hit eller klicka på dem nedan.</div>'; revealLab(); return; }
    const rec = findRecipe(mix);
    if (rec) { saveToBrain(rec); updateColl(); elLabResult.innerHTML = ""; elLabResult.appendChild(resultCard(blueprintFromRecipe(rec, mix))); revealLab(); return; }
    if (aiOn) {
      const prov = getLS(AI_PROVIDER, "claude"); const key = getLS(AI_KEY, "");
      if (key || prov !== "claude") { elLabResult.innerHTML = '<div class="labhint">🧠 FreeHub-arkitekten ritar…</div>'; revealLab(); aiCombo(mix).then((bp) => { elLabResult.innerHTML = ""; elLabResult.appendChild(resultCard(bp)); revealLab(); }).catch((err) => { elLabResult.innerHTML = ""; const note = document.createElement("div"); note.className = "labhint"; note.textContent = "FreeHub-agenten svarade inte (" + (err && err.message ? err.message : "fel") + ") – visar en ritning utan AI i stället. Tips: Claude Playground behöver köras via en server (Starta-NAT.cmd) för att nå Claude."; elLabResult.appendChild(note); elLabResult.appendChild(resultCard(blueprintIdea(mix))); revealLab(); }); return; }
      elLabResult.innerHTML = ""; elLabResult.appendChild(renderAgentPanel()); revealLab(); return;
    }
    elLabResult.innerHTML = ""; elLabResult.appendChild(resultCard(blueprintIdea(mix))); revealLab();
  }

  // Delad agent-motor: samma Claude/lokal-anrop för kombineraren och assistenten.
  async function callAgent(system, messages) {
    const provider = getLS(AI_PROVIDER, "claude");
    const key = getLS(AI_KEY, "");
    if (provider === "claude") {
      const model = getLS(AI_MODEL, "claude-opus-5-5") || "claude-opus-5-5";
      const res = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: model, max_tokens: 8000, system: system, messages: messages }) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      if (data.stop_reason === "refusal") throw new Error("avböjt av säkerhetsskäl");
      return (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
    }
    const url = getLS(AI_URL, "https://api.openai.com/v1/chat/completions");
    const model = getLS(AI_MODEL, "gpt-4o-mini") || "gpt-4o-mini";
    const headers = { "Content-Type": "application/json" }; if (key) headers["Authorization"] = "Bearer " + key;
    const res = await fetch(url, { method: "POST", headers: headers, body: JSON.stringify({ model: model, messages: [{ role: "system", content: system }].concat(messages), temperature: 0.9 }) });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    return (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
  }

  async function aiCombo(sel) {
    const persona = pickPersona(sel);
    const seed = Math.random().toString(36).slice(2, 7);
    const sys = "Du är Claude Playgrounds FreeHub-arkitekt. Personlighet: \"" + persona.n + "\" – " + persona.t + ". Du tänker som en påhittig, självlärd open source-byggare: du tar det som redan finns och remixar det på smartaste, mest oväntade sättet (ethical-hacker-mentalitet, alltid lagligt och konstruktivt), löser problem som en människa men med AI:ns förmåga att se mönster och nå enkel perfektion. Var djärv och konkret – föreslå kopplingar folk inte tänker på, och variera dig varje gång (frö: " + seed + "). Svara ENDAST med giltig JSON, inga kodstaket: {\"title\":\"kort slagkraftigt projektnamn\",\"vision\":\"vad det blir, en mening\",\"components\":[{\"n\":\"verktyg\",\"role\":\"dess roll i bygget\"}],\"flow\":\"hur delarna kopplas ihop – arkitektur och dataflöde\",\"steps\":[\"steg 1\",\"steg 2\",\"steg 3\",\"steg 4\"],\"superpower\":\"varför kombon är ovanligt kraftfull\",\"diff\":\"Lätt|Medel|Svår\",\"time\":\"grov tid\"}. Tidigare idéer att inte upprepa: " + JSON.stringify(brain.slice(-10).map((b) => b.name));
    const usr = "Kombinera dessa fria/öppna verktyg till ETT genialiskt, byggbart projekt: " + sel.map((t) => t.n + " (" + t.c + " – " + (t.k ? "signaturfunktion: " + t.k + "; " : "") + t.d + ")").join(" + ") + ". Bygg synergin kring vad varje verktyg är UNIKT bra på (signaturfunktionen), och hitta den icke-uppenbara kopplingen som får 1 + 1 att bli 3.";
    const txt = await callAgent(sys, [{ role: "user", content: usr }]);
    let obj; try { obj = JSON.parse(txt.replace(/^```json\s*|\s*```$/g, "").trim()); } catch (e) { obj = { title: "FreeHub-arkitektur", vision: txt.slice(0, 200), flow: "", steps: [], superpower: "", diff: "?", time: "?" }; }
    if (!obj.title) obj.title = obj.name || "FreeHub-arkitektur";
    if (!obj.vision && obj.d) obj.vision = obj.d;
    if (!obj.components || !obj.components.length) obj.components = sel.map((t) => ({ n: t.n, role: roleOf(t.n) }));
    obj.e = persona.e; obj.idea = true; obj.parts = sel.map((t) => t.n); obj.persona = persona; return obj;
  }

  function renderAgentPanel(onDone) {
    const p = document.createElement("div"); p.className = "agentpanel";
    const prov0 = getLS(AI_PROVIDER, "claude");
    const title = document.createElement("div"); title.className = "aptitle"; title.innerHTML = "⚙ FreeHub-agent <span>din egen nyckel – lagras bara lokalt i din webbläsare</span>"; p.appendChild(title);
    if (location.protocol === "file:") { const warn = document.createElement("div"); warn.className = "apwarn"; warn.innerHTML = "⚠️ Appen är öppnad som en fil, så <b>AI-läget kan inte nå Claude</b>. Starta i stället via <b>Starta-NAT.cmd</b> i mappen – då fungerar AI-svaren. (Själva Blupp fungerar även som fil.)"; p.appendChild(warn); }
    const mkrow = (label) => { const r = document.createElement("label"); r.className = "aprow"; const s = document.createElement("span"); s.textContent = label; r.appendChild(s); return r; };
    const provSel = document.createElement("select"); provSel.className = "apfield";
    [["claude", "Claude (Anthropic) – rekommenderas, som Omarchy"], ["openai", "Lokal / OpenAI-kompatibel (Ollama, LM Studio, OpenRouter)"]].forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; if (v === prov0) o.selected = true; provSel.appendChild(o); });
    const rProv = mkrow("Agent"); rProv.appendChild(provSel); p.appendChild(rProv);
    const modelInp = document.createElement("input"); modelInp.type = "text"; modelInp.className = "apfield"; modelInp.value = getLS(AI_MODEL, "") || (prov0 === "claude" ? "claude-opus-5-5" : "gpt-4o-mini");
    const rModel = mkrow("Modell"); rModel.appendChild(modelInp); p.appendChild(rModel);
    const keyInp = document.createElement("input"); keyInp.type = "password"; keyInp.className = "apfield"; keyInp.autocomplete = "off"; keyInp.value = getLS(AI_KEY, "");
    const rKey = mkrow("Nyckel"); rKey.appendChild(keyInp); p.appendChild(rKey);
    const urlInp = document.createElement("input"); urlInp.type = "text"; urlInp.className = "apfield"; urlInp.value = getLS(AI_URL, "") || "http://localhost:11434/v1/chat/completions";
    const rUrl = mkrow("Endpoint"); rUrl.appendChild(urlInp); p.appendChild(rUrl);
    const sync = () => { const isC = provSel.value === "claude"; rUrl.style.display = isC ? "none" : "flex"; keyInp.placeholder = isC ? "sk-ant-…" : "(valfritt för lokal)"; if (isC && /gpt|llama|mistral|qwen|mixtral|phi/i.test(modelInp.value)) modelInp.value = "claude-opus-5-5"; if (!isC && /claude/i.test(modelInp.value)) modelInp.value = "gpt-4o-mini"; };
    provSel.onchange = sync; sync();
    const bar = document.createElement("div"); bar.className = "apbtns";
    const saveB = document.createElement("button"); saveB.type = "button"; saveB.className = "blupp"; saveB.textContent = "Spara agent";
    saveB.onclick = () => { setLS(AI_PROVIDER, provSel.value); setLS(AI_MODEL, modelInp.value.trim()); setLS(AI_KEY, keyInp.value.trim()); setLS(AI_URL, urlInp.value.trim()); if (onDone) { onDone(); } else { aiOn = true; renderCombiner(); } };
    const closeB = document.createElement("button"); closeB.type = "button"; closeB.className = "labbtn"; closeB.textContent = "Stäng"; closeB.onclick = () => { if (elLabResult) elLabResult.innerHTML = ""; };
    bar.appendChild(saveB); bar.appendChild(closeB); p.appendChild(bar);
    const hint = document.createElement("div"); hint.className = "aphint"; hint.textContent = "Billigare modell: claude-haiku-5-5. Funkar bäst när Claude Playground körs via en lokal server/hosting (ren fil kan blockeras av webbläsaren). Lokal AI (Ollama) kan kräva start med öppen CORS.";
    p.appendChild(hint);
    return p;
  }

  function updateColl() {
    if (elCollCount) elCollCount.textContent = brain.length;
    if (!elColl) return; elColl.innerHTML = "";
    brain.slice().reverse().forEach((b) => { const chip = document.createElement("span"); chip.className = "collchip"; chip.textContent = b.name; chip.title = b.d || ""; elColl.appendChild(chip); });
  }

  function exportBrain() {
    let md = "# Claude Playground – min kombinations-hjärna\n\n" + brain.length + " sparade idéer.\n\n";
    brain.forEach((b) => { md += "## " + b.name + "\n" + (b.parts && b.parts.length ? "**Delar:** " + b.parts.join(" + ") + "\n\n" : "") + (b.d ? b.d + "\n\n" : "") + (b.how ? b.how + "\n\n" : ""); });
    try {
      const blob = new Blob([md], { type: "text/markdown" }); const a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "nat-hjarna.md"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) {}
  }

  function toggleAI() {
    if (aiOn) { aiOn = false; renderCombiner(); return; }
    const prov = getLS(AI_PROVIDER, "claude"); const key = getLS(AI_KEY, "");
    aiOn = true; renderCombiner();
    if (!key && prov === "claude" && elLabResult) { elLabResult.innerHTML = ""; elLabResult.appendChild(renderAgentPanel()); }
  }

  // ===================== FREEHUB-ASSISTENT (inbyggd Claude-ruta) =====================
  // Lägg till ett verktyg som AI:n föreslår – sparas lokalt och slås in i TOOLS direkt.
  function addUserTool(t) {
    if (!t || !t.u) return false;
    if (TOOLS.some((x) => x.u === t.u)) return false;
    const rec = { n: t.n, d: t.d || "", u: t.u, c: t.c || "Mina tillägg", e: t.e || "✨", r: typeof t.r === "number" ? t.r : 4.3, k: t.k || "" };
    const list = loadUserTools(); list.push(rec);
    try { localStorage.setItem(USER_TOOLS_KEY, JSON.stringify(list)); } catch (e) {}
    TOOLS.push(rec); byUrl[rec.u] = rec; try { fuse.add(rec); } catch (e) {}
    return true;
  }

  // Lätt markdown -> DOM (fetstil, `kod`, punkt-/numrerade listor, rubriker)
  function inlineMd(el, text) {
    const frag = document.createDocumentFragment();
    text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach((seg) => {
      if (/^\*\*[^*]+\*\*$/.test(seg)) { const b = document.createElement("b"); b.textContent = seg.slice(2, -2); frag.appendChild(b); }
      else if (/^`[^`]+`$/.test(seg)) { const c = document.createElement("code"); c.textContent = seg.slice(1, -1); frag.appendChild(c); }
      else if (seg) frag.appendChild(document.createTextNode(seg));
    });
    el.appendChild(frag);
  }
  function renderRichText(md) {
    const box = document.createElement("div"); box.className = "arich";
    if (window.marked && window.DOMPurify) {
      try {
        const raw = window.marked.parse(String(md || ""), { breaks: true, gfm: true });
        box.innerHTML = window.DOMPurify.sanitize(raw, { ADD_ATTR: ["target", "rel"] });
        box.querySelectorAll("a[href]").forEach((a) => { a.target = "_blank"; a.rel = "noopener noreferrer"; });
        return box;
      } catch (e) { box.innerHTML = ""; }
    }
    // Fallback (om marked/DOMPurify saknas, t.ex. en offline-kopia utan dem): enkel inbyggd renderare
    md.split(/\n{2,}/).forEach((block) => {
      const lines = block.split("\n").filter((l) => l.trim());
      if (!lines.length) return;
      const isUl = lines.every((l) => /^\s*[-*•]\s+/.test(l));
      const isOl = lines.every((l) => /^\s*\d+[.)]\s+/.test(l));
      if (isUl || isOl) {
        const list = document.createElement(isOl ? "ol" : "ul");
        lines.forEach((l) => { const li = document.createElement("li"); inlineMd(li, l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "")); list.appendChild(li); });
        box.appendChild(list);
      } else {
        const h = lines.length === 1 ? lines[0].match(/^(#{1,4})\s+(.*)$/) : null;
        if (h) { const el = document.createElement("div"); el.className = "ah"; inlineMd(el, h[2]); box.appendChild(el); }
        else { const p = document.createElement("p"); inlineMd(p, lines.join(" ")); box.appendChild(p); }
      }
    });
    return box;
  }

  let assistantMsgs = [], assistantBusy = false;
  let elAskLog = null, elAskInput = null, assistantOverlay = null;
  let combinePair = null; // två verktyg som släppts ihop på nätkartan

  // Retrieval: hitta de mest relevanta verktygen via Fuse (som AgentGPT:s sök) + några flaggskepp.
  function catalogIndex(goal) {
    const hits = goal && goal.trim() ? fuse.search(goal.trim()).slice(0, 26).map((r) => r.item) : [];
    const flags = sortByRank(TOOLS.filter((t) => (t.r || 0) >= 5)).slice(0, 14);
    const seen = new Set(); const list = [];
    hits.concat(flags).forEach((t) => { if (t && !seen.has(t.u)) { seen.add(t.u); list.push(t); } });
    return list.slice(0, 34).map((t) => "- " + t.n + " [" + t.c + "]" + (t.k ? " (" + t.k + ")" : "") + " – " + t.d).join("\n");
  }
  function assistantSystem() {
    return "Du är FreeHub – Claude Playgrounds inbyggda assistent och arkitekt. Claude Playground är ett bibliotek med " + TOOLS.length + " gratis och öppna verktyg i " + CAT_ORDER.length + " kategorier, plus en kombinerare och en nätkarta. "
      + "Du tänker som en påhittig, självlärd open source-byggare (ethical-hacker-mentalitet, alltid lagligt och konstruktivt): du tar det som redan finns och remixar det på smartaste, mest oväntade sättet, löser problem som en människa men med AI:ns förmåga att se mönster och nå enkel perfektion. "
      + "Du får en lista VERKTYG SOM FINNS I BIBLIOTEKET (de mest relevanta för frågan). Utgå i första hand från dem, referera med exakt namn, och bygg ihop dem till konkreta, byggbara idéer/stackar med tydliga steg. "
      + "Känner du till ett fritt/öppet verktyg som passar men INTE finns i listan, föreslå det – och lägg då en separat rad sist på EXAKT formen: [+NÄT] Namn | Kategori | kort beskrivning | https://url | emoji | nyckelord. "
      + "Svara på svenska, konkret och inspirerande men utan svammel. Använd gärna fetstil och punktlistor. Allt ska vara lagligt och open source/gratis.";
  }
  function assistantLog(role, text, temp) {
    if (!elAskLog) return null;
    const row = document.createElement("div"); row.className = "amsgrow " + role + (temp ? " temp" : "");
    if (role === "assistant") { const av = document.createElement("div"); av.className = "aava"; av.textContent = "🕸️"; row.appendChild(av); }
    const wrap = document.createElement("div"); wrap.className = "amsg " + role;
    if (temp) {
      wrap.innerHTML = '<span class="typing"><i></i><i></i><i></i></span>';
    } else if (role === "assistant") {
      const addables = [];
      const clean = text.replace(/^\s*\[\+N[ÄA]T\]\s*(.+)$/gim, (m, body) => {
        const p = body.split("|").map((s) => s.trim());
        if (p[0] && p[3] && /^https?:\/\//i.test(p[3])) addables.push({ n: p[0], c: p[1] || "Mina tillägg", d: p[2] || "", u: p[3], e: p[4] || "✨", k: p[5] || "" });
        return "";
      }).trim();
      wrap.appendChild(renderRichText(clean || text));
      addables.forEach((t) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "addtool";
        const exists = TOOLS.some((x) => x.u === t.u);
        b.textContent = exists ? "✔ " + t.n + " finns redan i Claude Playground" : "➕ Lägg till " + t.n + " i Claude Playground";
        b.disabled = exists;
        b.onclick = () => { if (addUserTool(t)) { b.textContent = "✔ " + t.n + " tillagt (syns överallt efter omladdning)"; b.disabled = true; } };
        wrap.appendChild(b);
      });
    } else { wrap.textContent = text; }
    row.appendChild(wrap);
    elAskLog.appendChild(row); elAskLog.scrollTop = elAskLog.scrollHeight; return row;
  }
  async function assistantAsk(goal) {
    if (assistantBusy || !goal) return;
    assistantLog("user", goal);
    const prov = getLS(AI_PROVIDER, "claude"), key = getLS(AI_KEY, "");
    if (!key && prov === "claude") { assistantLog("assistant", "Jag behöver din egen Claude-nyckel först. Öppna **⚙ Agent** nedan och klistra in den (den sparas bara lokalt i din webbläsare) – eller välj en lokal AI."); openAgentInAssistant(); return; }
    assistantMsgs.push({ role: "user", content: goal });
    assistantBusy = true; const think = assistantLog("assistant", "🧠 FreeHub tänker…", true);
    try {
      const pairNote = combinePair ? ("\n\nANVÄNDAREN HAR SLÄPPT IHOP DESSA TVÅ VERKTYG PÅ NÄTKARTAN – utgå från dem och deras specialfunktioner: " + combinePair.map((t) => t.n + " (" + t.c + (t.k ? " – " + t.k : "") + " – " + t.d + ")").join("  +  ") + ". Föreslå FLERA olika, konkreta saker man kan BYGGA av just dem, anpassat efter användarens intresse/syfte.") : "";
      const sys = assistantSystem() + pairNote + "\n\nVERKTYG SOM FINNS I BIBLIOTEKET (relevanta för frågan):\n" + catalogIndex(goal + " " + (combinePair ? combinePair.map((t) => t.n + " " + (t.k || "")).join(" ") : ""));
      const reply = await callAgent(sys, assistantMsgs.slice(-10));
      if (think && think.remove) think.remove();
      assistantMsgs.push({ role: "assistant", content: reply });
      assistantLog("assistant", reply);
    } catch (err) {
      if (think && think.remove) think.remove();
      assistantLog("assistant", "Kunde inte nå agenten (" + (err && err.message ? err.message : "fel") + "). Tips: starta Claude Playground via **Starta-NAT.cmd** så Claude kan nås, och kontrollera att nyckeln stämmer.");
    }
    assistantBusy = false; if (elAskInput) elAskInput.focus();
  }
  function openAgentInAssistant() {
    if (!elAskLog) return;
    const wrap = document.createElement("div"); wrap.className = "amsg assistant panelmsg";
    wrap.appendChild(renderAgentPanel(() => {
      wrap.remove();
      assistantLog("assistant", "Agent sparad ✔ Fråga mig vad som helst nu.");
      const g = assistantOverlay && assistantOverlay.querySelector(".askfoot .labbtn"); if (g) g.textContent = "⚙ Agent: " + (getLS(AI_PROVIDER, "claude") === "claude" ? "Claude" : "Lokal");
    }));
    elAskLog.appendChild(wrap); elAskLog.scrollTop = elAskLog.scrollHeight;
  }
  function greetAssistant() {
    assistantLog("assistant", "Hej! Jag är **FreeHub** – jag känner Claude Playgrounds " + TOOLS.length + " gratis/öppna verktyg. Säg vad du vill bygga eller lösa, så plockar jag ihop de bästa verktygen till en konkret plan. Jag kan också föreslå nya verktyg och lägga in dem i biblioteket.");
    if (location.protocol === "file:") { assistantLog("assistant", "⚠️ Appen är öppnad som en fil, så jag kan inte nå Claude för att svara. Stäng och starta via **Starta-NAT.cmd** i mappen – då funkar jag fullt ut."); }
  }
  function buildAssistant() {
    if (assistantOverlay) return assistantOverlay;
    const ov = document.createElement("div"); ov.className = "askoverlay"; ov.setAttribute("hidden", "");
    const panel = document.createElement("div"); panel.className = "askpanel";
    const head = document.createElement("div"); head.className = "askhead";
    const avh = document.createElement("div"); avh.className = "askava-h"; avh.textContent = "🕸️";
    const title = document.createElement("div"); title.className = "asktitle"; title.innerHTML = "<span class=\"dot\"></span>FreeHub-assistent <span>känner bibliotekets " + TOOLS.length + " verktyg · din egen nyckel</span>";
    const x = document.createElement("button"); x.type = "button"; x.className = "askclose"; x.textContent = "✕"; x.title = "Stäng"; x.onclick = closeAssistant;
    head.appendChild(avh); head.appendChild(title); head.appendChild(x); panel.appendChild(head);
    elAskLog = document.createElement("div"); elAskLog.className = "asklog"; panel.appendChild(elAskLog);
    const chipsRow = document.createElement("div"); chipsRow.className = "askchips";
    ["Bygg mig ett eget Netflix", "Verktyg för att ladda ner och klippa video", "En lokal AI-assistent utan moln", "Överraska mig med en galen kombination"].forEach((q) => {
      const ch = document.createElement("button"); ch.type = "button"; ch.className = "askchip"; ch.textContent = q; ch.onclick = () => { if (!assistantBusy) assistantAsk(q); }; chipsRow.appendChild(ch);
    });
    panel.appendChild(chipsRow);
    const form = document.createElement("form"); form.className = "askform";
    elAskInput = document.createElement("input"); elAskInput.type = "text"; elAskInput.className = "askinput"; elAskInput.placeholder = "Fråga FreeHub, eller skriv ett mål att bygga…";
    const send = document.createElement("button"); send.type = "submit"; send.className = "asksend"; send.textContent = "➤"; send.title = "Skicka";
    form.onsubmit = (e) => { e.preventDefault(); const v = elAskInput.value.trim(); if (v && !assistantBusy) { elAskInput.value = ""; assistantAsk(v); } };
    form.appendChild(elAskInput); form.appendChild(send); panel.appendChild(form);
    const foot = document.createElement("div"); foot.className = "askfoot";
    const gear = document.createElement("button"); gear.type = "button"; gear.className = "labbtn tiny"; gear.textContent = "⚙ Agent: " + (getLS(AI_PROVIDER, "claude") === "claude" ? "Claude" : "Lokal"); gear.onclick = openAgentInAssistant;
    const clr = document.createElement("button"); clr.type = "button"; clr.className = "labbtn tiny"; clr.textContent = "↺ Nytt samtal"; clr.onclick = () => { assistantMsgs = []; combinePair = null; if (elAskLog) elAskLog.innerHTML = ""; greetAssistant(); };
    foot.appendChild(gear); foot.appendChild(clr); panel.appendChild(foot);
    ov.appendChild(panel);
    ov.addEventListener("click", (e) => { if (e.target === ov) closeAssistant(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAssistant(); });
    document.body.appendChild(ov); assistantOverlay = ov; return ov;
  }
  function openAssistant() {
    buildAssistant(); assistantOverlay.removeAttribute("hidden"); document.documentElement.classList.add("askopen");
    if (!assistantMsgs.length && elAskLog && !elAskLog.children.length) greetAssistant();
    if (elAskInput) setTimeout(() => elAskInput.focus(), 30);
  }
  function closeAssistant() { if (assistantOverlay) assistantOverlay.setAttribute("hidden", ""); document.documentElement.classList.remove("askopen"); }

  // Nätkartan: släpp en app ovanpå en annan -> Bling! -> assistenten frågar ditt syfte och ger förslag.
  function combineOnMap(a, b) {
    if (!a || !b || a.u === b.u) return;
    combinePair = [a, b]; mix = [a, b];
    openAssistant();
    assistantMsgs = []; if (elAskLog) elAskLog.innerHTML = "";
    assistantLog("assistant", "💥 **Bling!** Du släppte ihop **" + a.n + "** + **" + b.n + "**. Vad vill du bygga – eller vad är du intresserad av? Berätta kort, så visar jag vad just den här kombinationen kan bli för dig.");
    if (elAskInput) setTimeout(() => elAskInput.focus(), 40);
  }

  (function addAssistant() {
    if (!search || !search.parentNode) return;
    const btn = document.createElement("button"); btn.type = "button"; btn.className = "askbtn"; btn.title = "Fråga FreeHub-assistenten"; btn.textContent = "💬";
    btn.onclick = openAssistant; search.parentNode.appendChild(btn);
  })();

  function pickCard(t) {
    const c = document.createElement("div"); c.className = "pick" + (mix.some((m) => m.u === t.u) ? " inmix" : ""); c.title = t.n + " — " + t.d;
    c.setAttribute("draggable", "true");
    c.ondragstart = (e) => { try { e.dataTransfer.setData("text/plain", t.u); } catch (err) {} };
    const col = colorOf(t.c); c.style.setProperty("--c1", col[0]); c.style.setProperty("--c2", col[1]);
    const ic = document.createElement("div"); ic.className = "pickico";
    let host = ""; try { host = new URL(t.u).hostname; } catch (e) {}
    if (host) { const img = document.createElement("img"); img.src = "https://icons.duckduckgo.com/ip3/" + host + ".ico"; img.alt = ""; img.loading = "lazy"; img.onerror = () => { ic.textContent = t.e; }; ic.appendChild(img); } else ic.textContent = t.e;
    const nm = document.createElement("div"); nm.className = "pickname"; nm.textContent = t.n;
    c.appendChild(ic); c.appendChild(nm); c.onclick = () => addToMix(t); return c;
  }

  function renderCombiner() {
    grid.className = "grid lab"; grid.innerHTML = "";
    const lab = document.createElement("div"); lab.className = "labwrap";

    // Mixern (drop-zon)
    const cauldron = document.createElement("div"); cauldron.className = "cauldron";
    cauldron.ondragover = (e) => { e.preventDefault(); cauldron.classList.add("over"); };
    cauldron.ondragleave = () => cauldron.classList.remove("over");
    cauldron.ondrop = (e) => { e.preventDefault(); cauldron.classList.remove("over"); let u = ""; try { u = e.dataTransfer.getData("text/plain"); } catch (err) {} if (byUrl[u]) addToMix(byUrl[u]); };

    const mixhead = document.createElement("div"); mixhead.className = "mixhead"; mixhead.textContent = "🧪 Mixern"; cauldron.appendChild(mixhead);
    const mixrow = document.createElement("div"); mixrow.className = "mixrow";
    if (!mix.length) { const ph = document.createElement("div"); ph.className = "mixph"; ph.textContent = "Dra hit verktyg (eller klicka nedan). Minst två för en blupp."; mixrow.appendChild(ph); }
    mix.forEach((t) => { const chip = document.createElement("div"); chip.className = "mixchip"; chip.textContent = t.n; const x = document.createElement("button"); x.type = "button"; x.className = "mixx"; x.textContent = "×"; x.title = "Ta bort"; x.onclick = () => removeFromMix(t.u); chip.appendChild(x); mixrow.appendChild(chip); });
    cauldron.appendChild(mixrow);

    const btns = document.createElement("div"); btns.className = "labbtns";
    const blupp = document.createElement("button"); blupp.type = "button"; blupp.className = "blupp"; blupp.textContent = "Blupp!"; blupp.onclick = doBlupp;
    const rnd = document.createElement("button"); rnd.type = "button"; rnd.className = "labbtn"; rnd.textContent = "🎲 Slumpa ihop"; rnd.onclick = () => { if (RECIPES.length) { const r = RECIPES[Math.floor(Math.random() * RECIPES.length)]; mix = r.parts.map((n) => TOOLS.find((t) => t.n === n)).filter(Boolean); renderCombiner(); setTimeout(doBlupp, 30); } };
    const clr = document.createElement("button"); clr.type = "button"; clr.className = "labbtn"; clr.textContent = "Rensa"; clr.onclick = () => { mix = []; renderCombiner(); };
    const ai = document.createElement("button"); ai.type = "button"; ai.className = "labbtn" + (aiOn ? " on" : ""); ai.textContent = aiOn ? "🧠 FreeHub: på" : "🧠 FreeHub"; ai.onclick = toggleAI;
    const gear = document.createElement("button"); gear.type = "button"; gear.className = "labbtn"; gear.textContent = "⚙ Agent: " + (getLS(AI_PROVIDER, "claude") === "claude" ? "Claude" : "Lokal"); gear.title = "Välj agent (din egen nyckel, lagras lokalt)"; gear.onclick = () => { if (elLabResult) { elLabResult.innerHTML = ""; elLabResult.appendChild(renderAgentPanel()); } };
    btns.appendChild(blupp); btns.appendChild(rnd); btns.appendChild(clr); btns.appendChild(ai); btns.appendChild(gear); cauldron.appendChild(btns);

    elLabResult = document.createElement("div"); elLabResult.className = "labresult"; cauldron.appendChild(elLabResult);
    lab.appendChild(cauldron);

    // Hjärnan (samling)
    const coll = document.createElement("div"); coll.className = "collection";
    const ch = document.createElement("div"); ch.className = "collhead";
    const ct = document.createElement("span"); ct.textContent = "🧠 Din hjärna – upptäckta idéer ("; elCollCount = document.createElement("b"); elCollCount.textContent = brain.length; const ce = document.createTextNode(")");
    const exp = document.createElement("button"); exp.type = "button"; exp.className = "labbtn tiny"; exp.textContent = "⇪ Exportera"; exp.onclick = exportBrain;
    ch.appendChild(ct); ch.appendChild(elCollCount); ch.appendChild(ce); ch.appendChild(exp); coll.appendChild(ch);
    elColl = document.createElement("div"); elColl.className = "collchips"; coll.appendChild(elColl); updateColl();
    lab.appendChild(coll);

    // Verktygsväljare (sökbar)
    const pickwrap = document.createElement("div"); pickwrap.className = "pickwrap";
    const hint = document.createElement("div"); hint.className = "pickhint"; hint.textContent = query.trim() ? ("Träffar för “" + query.trim() + "” – klicka eller dra till mixern:") : "Populära att börja med (sök ovan för fler):";
    pickwrap.appendChild(hint);
    const base = query.trim() ? fuse.search(query.trim()).map((r) => r.item) : sortByRank(TOOLS.filter((t) => (t.r || 0) >= 5)).slice(0, 30);
    const pg = document.createElement("div"); pg.className = "pickgrid"; base.slice(0, 60).forEach((t) => pg.appendChild(pickCard(t))); pickwrap.appendChild(pg);
    lab.appendChild(pickwrap);

    grid.appendChild(lab);
    countEl.textContent = RECIPES.length + " recept · " + brain.length + " i din hjärna";
  }

  // ===================== NÄTKARTA (zoombar spindelnäts-vy) =====================
  function renderWebMap() {
    grid.className = "grid webmap"; grid.innerHTML = ""; if (catsEl) catsEl.innerHTML = "";
    // starkast innerst; samma betyg sorteras per kategori -> färgband utåt
    const tools = TOOLS.slice().sort((a, b) => (b.r || 0) - (a.r || 0) || a.c.localeCompare(b.c, "sv") || a.n.localeCompare(b.n, "sv"));
    const R0 = 210, DR = 168, PITCH = 108;
    const placed = []; let idx = 0, ring = 0;
    while (idx < tools.length) {
      const R = R0 + ring * DR;
      const cap = Math.max(6, Math.floor((2 * Math.PI * R) / PITCH));
      const n = Math.min(cap, tools.length - idx);
      for (let k = 0; k < n; k++) {
        const ang = (k / cap) * Math.PI * 2 - Math.PI / 2 + (ring % 2 ? Math.PI / cap : 0);
        placed.push({ t: tools[idx + k], R: R, ang: ang });
      }
      idx += n; ring++;
    }
    const maxR = R0 + (ring - 1) * DR, pad = 170, size = (maxR + pad) * 2, c = size / 2;

    const vp = document.createElement("div"); vp.className = "webvp";
    const canvas = document.createElement("div"); canvas.className = "webcanvas"; canvas.style.width = size + "px"; canvas.style.height = size + "px";
    const spokes = 24; let sp = "";
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; sp += '<line x1="' + c + '" y1="' + c + '" x2="' + (c + Math.cos(a) * maxR) + '" y2="' + (c + Math.sin(a) * maxR) + '"/>'; }
    for (let r = 0; r < ring; r++) { const rr = R0 + r * DR; const pts = []; for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; pts.push((c + Math.cos(a) * rr) + "," + (c + Math.sin(a) * rr)); } sp += '<polygon points="' + pts.join(" ") + '"/>'; }
    canvas.innerHTML = '<svg class="webthreads" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' + sp + '</svg>';
    const hub = document.createElement("div"); hub.className = "webhub"; hub.style.left = c + "px"; hub.style.top = c + "px"; hub.textContent = "CP"; canvas.appendChild(hub);

    let sc = 1, tx = 0, ty = 0, dragMoved = false;
    const apply = () => { canvas.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + sc + ")"; canvas.classList.toggle("zoomed", sc >= 0.62); };
    const clamp = (v) => Math.max(0.12, Math.min(2.6, v));
    const vpW = () => vp.clientWidth || window.innerWidth, vpH = () => vp.clientHeight || 560;
    const fit = () => { const s = clamp(Math.min(vpW() / size, vpH() / size) * 0.96); sc = s; tx = (vpW() - size * sc) / 2; ty = (vpH() - size * sc) / 2; apply(); };
    const zoomAt = (px, py, f) => { const ns = clamp(sc * f), k = ns / sc; tx = px - k * (px - tx); ty = py - k * (py - ty); sc = ns; apply(); };

    placed.forEach((pp) => {
      const t = pp.t, x = c + Math.cos(pp.ang) * pp.R, y = c + Math.sin(pp.ang) * pp.R;
      const node = document.createElement("button"); node.type = "button"; node.className = "webnode"; node.style.left = x + "px"; node.style.top = y + "px"; node.title = t.n + " — " + t.d;
      const col = colorOf(t.c); node.style.setProperty("--c1", col[0]); node.style.setProperty("--c2", col[1]);
      const ic = document.createElement("div"); ic.className = "webico";
      let host = ""; try { host = new URL(t.u).hostname; } catch (e) {}
      if (host) { const img = document.createElement("img"); img.src = "https://icons.duckduckgo.com/ip3/" + host + ".ico"; img.alt = ""; img.loading = "lazy"; img.onerror = () => { ic.textContent = t.e; }; ic.appendChild(img); } else ic.textContent = t.e;
      const lb = document.createElement("span"); lb.className = "weblabel"; lb.textContent = t.n;
      node.appendChild(ic); node.appendChild(lb);
      node.addEventListener("click", () => { if (!dragMoved) window.open(t.u, "_blank", "noopener,noreferrer"); });
      // Dra en app ovanpå en annan -> kombinera (Bling!)
      node.draggable = true;
      node.addEventListener("pointerdown", (e) => e.stopPropagation());
      node.addEventListener("dragstart", (e) => { try { e.dataTransfer.setData("text/plain", t.u); e.dataTransfer.effectAllowed = "copy"; } catch (err) {} node.classList.add("dragging"); });
      node.addEventListener("dragend", () => node.classList.remove("dragging"));
      node.addEventListener("dragover", (e) => { e.preventDefault(); node.classList.add("droptarget"); });
      node.addEventListener("dragleave", () => node.classList.remove("droptarget"));
      node.addEventListener("drop", (e) => { e.preventDefault(); node.classList.remove("droptarget"); let u = ""; try { u = e.dataTransfer.getData("text/plain"); } catch (err) {} const a = byUrl[u]; if (a && a.u !== t.u) combineOnMap(a, t); });
      canvas.appendChild(node);
    });
    vp.appendChild(canvas);

    const ctr = document.createElement("div"); ctr.className = "webctrls";
    const mkb = (txt, fn, title) => { const b = document.createElement("button"); b.type = "button"; b.className = "webbtn"; b.textContent = txt; b.title = title; b.onclick = fn; return b; };
    ctr.appendChild(mkb("＋", () => zoomAt(vpW() / 2, vpH() / 2, 1.25), "Zooma in"));
    ctr.appendChild(mkb("－", () => zoomAt(vpW() / 2, vpH() / 2, 0.8), "Zooma ut"));
    ctr.appendChild(mkb("⤢", () => fit(), "Visa hela nätet"));
    vp.appendChild(ctr);

    vp.addEventListener("wheel", (e) => { e.preventDefault(); const rect = vp.getBoundingClientRect(); zoomAt(e.clientX - rect.left, e.clientY - rect.top, e.deltaY < 0 ? 1.12 : 0.89); }, { passive: false });
    let down = false, sx = 0, sy = 0;
    vp.addEventListener("pointerdown", (e) => { down = true; dragMoved = false; sx = e.clientX; sy = e.clientY; vp.classList.add("grabbing"); try { vp.setPointerCapture(e.pointerId); } catch (err) {} });
    vp.addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - sx, dy = e.clientY - sy; if (Math.abs(dx) + Math.abs(dy) > 4) dragMoved = true; tx += dx; ty += dy; sx = e.clientX; sy = e.clientY; apply(); });
    const up = () => { down = false; vp.classList.remove("grabbing"); };
    vp.addEventListener("pointerup", up); vp.addEventListener("pointerleave", up); vp.addEventListener("pointercancel", up);

    apply(); grid.appendChild(vp);
    if (countEl) countEl.textContent = tools.length + " appar i nätet — dra bakgrunden för att flytta, scrolla för att zooma, släpp en app på en annan för att kombinera";
    if (blurbEl) blurbEl.textContent = "🕸️ Nätkartan: de starkaste innerst, kategorier som färgband utåt. Klicka en app för att öppna den — eller dra en app ovanpå en annan så kombinerar FreeHub dem (Bling!).";
    const refit = () => { const top = vp.getBoundingClientRect().top; vp.style.height = Math.max(300, window.innerHeight - top - 14) + "px"; fit(); };
    requestAnimationFrame(function () { requestAnimationFrame(refit); }); setTimeout(refit, 150);
  }

  function render() {
    kbIndex = -1;
    document.documentElement.classList.toggle("mapmode", !!webView);
    if (webView) return renderWebMap();
    const w = WORLDS.find((x) => x.key === activeWorld) || WORLDS[0];
    if (w.cats.indexOf("__combine__") >= 0) return renderCombiner();
    if (query.trim()) return renderSearch();
    return renderWorld();
  }

  function drawWeb() {
    if (!web) return; const w = window.innerWidth, h = window.innerHeight; const cx = w * 0.5, cy = h * 0.32, R = Math.max(w, h) * 1.05, spokes = 20, rings = 9; let p = "";
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; p += '<line x1="' + cx + '" y1="' + cy + '" x2="' + (cx + Math.cos(a) * R) + '" y2="' + (cy + Math.sin(a) * R) + '"/>'; }
    for (let r = 1; r <= rings; r++) { const rr = R * (r / rings); const pts = []; for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; pts.push((cx + Math.cos(a) * rr) + "," + (cy + Math.sin(a) * rr)); } p += '<polygon points="' + pts.join(" ") + '"/>'; }
    web.innerHTML = '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + " " + h + '" preserveAspectRatio="xMidYMid slice">' + p + "</svg>";
  }

  search.addEventListener("input", (e) => { query = e.target.value; if (query.trim()) { webView = false; const mb = search.parentNode && search.parentNode.querySelector(".mapbtn"); if (mb) mb.classList.remove("on"); } render(); kbIndex = query.trim() ? 0 : -1; kbPaint(); });
  window.addEventListener("resize", drawWeb);

  // --- Tangentbord: gör appen superenkel att använda ---
  function kbTiles() { return Array.prototype.slice.call(grid.querySelectorAll("a.app")); }
  function kbPaint() { const tiles = kbTiles(); tiles.forEach((el, i) => el.classList.toggle("kbfocus", i === kbIndex)); if (kbIndex >= 0 && tiles[kbIndex]) tiles[kbIndex].scrollIntoView({ block: "nearest" }); }
  function kbMove(d) { const tiles = kbTiles(); if (!tiles.length) return; kbIndex = (kbIndex < 0) ? (d > 0 ? 0 : tiles.length - 1) : kbIndex + d; if (kbIndex < 0) kbIndex = tiles.length - 1; if (kbIndex >= tiles.length) kbIndex = 0; kbPaint(); }
  function kbOpen() { const tiles = kbTiles(); const el = tiles[kbIndex < 0 ? 0 : kbIndex]; if (el) el.click(); }
  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || ""; const inOtherField = /^(INPUT|TEXTAREA|SELECT)$/.test(tag) && e.target !== search;
    if (e.key === "/" && !inOtherField && document.activeElement !== search) { e.preventDefault(); search.focus(); if (search.select) search.select(); return; }
    if (inOtherField) return;
    if (e.key === "ArrowDown" || e.key === "ArrowRight") { if (kbTiles().length) { e.preventDefault(); kbMove(1); } }
    else if (e.key === "ArrowUp" || e.key === "ArrowLeft") { if (kbTiles().length) { e.preventDefault(); kbMove(-1); } }
    else if (e.key === "Enter") { if (kbTiles().length) { e.preventDefault(); kbOpen(); } }
    else if (e.key === "Escape") { if (search.value) { search.value = ""; query = ""; render(); } else if (document.activeElement === search) { search.blur(); } }
  });

  setActiveWorld(activeWorld);
  if (blurbEl) { const w0 = WORLDS.find((x) => x.key === activeWorld); blurbEl.textContent = w0 ? w0.blurb : ""; }
  (function fillStats() {
    const el = document.getElementById("stats"); if (!el) return; el.innerHTML = "";
    [[TOOLS.length, "verktyg"], [CAT_ORDER.length, "kategorier"], [1, "kombinerare"], [1, "nätkarta"]].forEach(function (p) {
      const s = document.createElement("span"); s.className = "stat";
      const b = document.createElement("b"); b.textContent = p[0]; s.appendChild(b); s.appendChild(document.createTextNode(" " + p[1])); el.appendChild(s);
    });
  })();
  buildSubChips(activeWorld); drawWeb(); render();
  try { if (search) search.focus(); } catch (e) {}
})();
