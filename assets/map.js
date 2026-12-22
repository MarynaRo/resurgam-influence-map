/* Resurgam influence and events map: all behaviour.

   1 Light and dark      5 State                 9 Camera              13 Choosing            17 Timeline and list
   2 Words               6 Language of links    10 Flags and arrows    14 Panel               18 Putting it together
   3 Data                7 Small drawings       11 Stories             15 Search              19 Address and links
   4 Dates               8 The map              12 Time and Play       16 Tools               20 Inside another page

   One SVG lives for the whole visit. A new date or a new choice never draws the map again: shapes only change their
   colour class, flags and arrows are D3 joins, and one clock (tick) moves the camera, draws arrows and slides names. */
(async function () {
"use strict";
if (window.noStyle) return window.mapFailed(); // assets/map.css did not arrive: without it nobody can use the page
const $ = id => document.getElementById(id), root = document.documentElement;
const HERE = document.currentScript && document.currentScript.src; // empty in the one-file copy
const BASE = HERE ? new URL("../", HERE).href : "";
const query = new URLSearchParams(location.search);
const FRAMED = window.parent !== window;
const WIDE = matchMedia("(min-width: 960px)"), PHONE = matchMedia("(max-width: 640px)"), CALM = matchMedia("(prefers-reduced-motion: reduce)");
const calm = () => CALM.matches;
const smooth = () => (calm() ? "auto" : "smooth");
let byKey = false; // the last action came from the keyboard: then the focus moves to what opened
addEventListener("keydown", () => { byKey = true; }, true);
addEventListener("pointerdown", () => { byKey = false; }, true);
const focusHead = h => { if (byKey && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }; // the button that was pressed is gone: the reader goes on from the heading

// =========================================================================
// 1 LIGHT AND DARK. The same technique as the site: class "dark" or "light" on <html>, choice in localStorage "theme".
// =========================================================================
const setTheme = (() => {
  const sw = $("theme"), sys = matchMedia("(prefers-color-scheme: dark)"), forced = /^(dark|light)$/.test(query.get("theme") || "");
  const show = t => {
    root.classList.add("switching"); // no transitions for two frames, so that all parts turn together
    requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("switching")));
    root.classList.toggle("dark", t === "dark");
    root.classList.toggle("light", t !== "dark");
    sw.setAttribute("aria-checked", t === "dark");
  };
  const follow = () => {
    let s = null;
    try { s = localStorage.getItem("theme"); } catch (err) { /* storage is closed */ }
    show(s === "dark" || s === "light" ? s : sys.matches ? "dark" : "light");
  };
  show(root.classList.contains("dark") ? "dark" : "light");
  sw.addEventListener("click", () => {
    const t = root.classList.contains("dark") ? "light" : "dark";
    show(t);
    try { localStorage.setItem("theme", t); } catch (err) { /* not stored */ }
  });
  if (!forced) {
    addEventListener("storage", ev => { if (ev.key === "theme") follow(); });
    sys.addEventListener("change", follow);
  }
  return show;
})();
// Inside the site: the site page tells the map its mode (more messages in part 20).
const FRIENDS = new Set(["https://resurgamhub.org", "https://www.resurgamhub.org", "http://localhost:3000", location.origin]);
const order = ev => (FRAMED && ev.source === parent && FRIENDS.has(ev.origin) && ev.data && ev.data.to === "resurgam-map" ? ev.data : null);
function post(type, more) { if (FRAMED) parent.postMessage({ from: "resurgam-map", v: 1, type, ...more }, "*"); }
addEventListener("message", ev => { const m = order(ev); if (m && m.type === "theme" && (m.theme === "dark" || m.theme === "light")) setTheme(m.theme); });

// =========================================================================
// 2 WORDS
// =========================================================================
const MEANS = ["energy", "money", "sanctions", "law", "votes", "diplomacy", "media", "military"];
// Plain words for each kind of influence: [short label, words used in a sentence]
const MEAN_TEXT = {
  energy: ["Energy", "energy (gas, oil, nuclear)"], money: ["Money", "money and ownership"], sanctions: ["Sanctions", "sanctions"],
  law: ["Law and courts", "law and courts"], votes: ["Votes and vetoes", "votes and vetoes"], diplomacy: ["Diplomacy", "diplomacy"],
  media: ["Media and ideas", "media and ideas"], military: ["Military", "military force"]
};
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// Country: name, longitude and latitude of the capital. EU stands for the European Union: its flag has a free place in the North Sea, because Brussels is full of flags.
const C = Object.assign(Object.create(null), {
  RU: ["Russia", 37.62, 55.75], UA: ["Ukraine", 30.52, 50.45], SK: ["Slovakia", 17.11, 48.15], HU: ["Hungary", 19.04, 47.5],
  CZ: ["Czech Republic", 14.42, 50.09], HR: ["Croatia", 15.98, 45.81], BA: ["Bosnia and Herzegovina", 18.41, 43.86],
  RS: ["Serbia", 20.46, 44.8], BG: ["Bulgaria", 23.32, 42.7], RO: ["Romania", 26.1, 44.43], MD: ["Moldova", 28.86, 47.01],
  TR: ["Türkiye", 32.85, 39.93], AZ: ["Azerbaijan", 49.87, 40.41], NO: ["Norway", 10.75, 59.91], DZ: ["Algeria", 3.06, 36.75],
  FR: ["France", 2.35, 48.86], US: ["United States", -77.04, 38.9], EU: ["European Union", 3.4, 55.6], BE: ["Belgium", 4.7, 50.5],
  LU: ["Luxembourg", 6.13, 49.61], CH: ["Switzerland", 7.45, 46.95], GB: ["United Kingdom", -0.13, 51.5], AT: ["Austria", 16.37, 48.21],
  GR: ["Greece", 23.73, 37.98], ES: ["Spain", -3.7, 40.42], NL: ["Netherlands", 4.9, 52.37]
});
// Other names that people type into the search box. The names in the six languages of the site come from the browser.
const ALSO = {
  US: "USA America U.S.", GB: "UK Britain England", TR: "Turkey", CZ: "Czechia", EU: "EU Brussels", BA: "Bosnia", NL: "Holland", RU: "Russian Federation Moscow Kremlin"
};
const cname = c => (C[c] ? C[c][0] : c);
// A name inside a sentence: "the European Union", and "The European Union" at the beginning.
const needsThe = name => /^(United |European Union|Netherlands|Czech Republic|Dominican Republic|Central African|Philippines|Maldives|Bahamas|Gambia|Vatican|Republic of|DR Congo|.* Islands$)/.test(name);
const The = c => (needsThe(cname(c)) ? "The " : ""), the = c => (needsThe(cname(c)) ? "the " : "");
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const short = (s, n = 150) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

// =========================================================================
// 3 DATA
// =========================================================================
// A download copy holds all its files inside the page, so it works without a server (see scripts/build_offline.py).
const BUNDLE = window.RESURGAM_BUNDLE || null;
async function loadJson(path) {
  if (BUNDLE && BUNDLE.files[path]) return BUNDLE.files[path];
  for (let turn = 1; ; turn++) { // a file that did not come is asked for once more
    try {
      const r = await fetch(BASE + path, AbortSignal.timeout ? { signal: AbortSignal.timeout(20000) } : {});
      if (r.ok) return await r.json();
      throw Object.assign(new Error(path), { status: r.status });
    } catch (err) {
      if (turn === 2 || err.status === 404 || err.name === "TimeoutError") throw err; // a line that gave nothing for 20 seconds is not asked again
      await new Promise(ok => setTimeout(ok, 700));
    }
  }
}
function message(title, text, again) {
  $("app").hidden = true; $("msg").hidden = false; root.dataset.map = "message";
  $("msg").querySelector(".sec").classList.remove("load");
  $("msg").querySelector("h1").textContent = title; $("msg").querySelector("p").textContent = text; $("again").hidden = !again;
  post("ready"); // the site answers with its light or dark mode
}
$("again").addEventListener("click", () => location.reload());
const files = Object.fromEntries(["events", "links", "actors", "countries", "articles", "stories"].map(n => [n, loadJson(`data/${n}.json`)]));
files.world = loadJson("vendor/countries-110m.json");
Object.values(files).forEach(p => p.catch(() => {})); // each failure is handled below
const PREPARE = ["In preparation", "The map has no approved content yet. This page will show events in the order of time and the influence between countries. Only content approved by the author appears here."];
const BROKEN = ["The map did not load", "Please check your internet connection and try again.", true];
let events, links, actors, world = null, siteCountries = [], AR = new Map(), stories = [], incomplete = false, noArts = false;
try { events = await files.events; } catch (err) { return message(...(err.status === 404 ? PREPARE : BROKEN)); }
if (!events || !events.length) return message(...PREPARE);
try { [links, actors] = await Promise.all([files.links, files.actors]); } catch (err) { return message(...BROKEN); }
try { world = await files.world; } catch (err) { incomplete = true; }
try { stories = await files.stories; } catch (err) { incomplete = true; }
try {
  const [cs, arts] = await Promise.all([files.countries, files.articles]);
  AR = new Map(arts.map(a => [a.id, a]));
  siteCountries = cs.map(c => ({ ...c, arts: c.articles.map(id => AR.get(id)).filter(Boolean).sort((a, b) => (a.date < b.date ? 1 : -1)) }));
} catch (err) { incomplete = noArts = true; } // then the page leaves the numbers of articles out: "0 articles" would be untrue

// The map shows only countries and the European Union. What a person, a company, a party, a pipeline or a foundation does
// counts for its country. The names stay in the texts, in the articles and in the search box.
let inner = [];      // influence inside one country
let people = [];     // names for the search box
{
  const EU_BODIES = new Set(["european-commission", "european-parliament", "cjeu"]);
  const countryActor = new Map(actors.filter(a => a.type === "country").map(a => [a.country, a.id]));
  actors.forEach(a => {
    if (a.type === "country" || a.id === "eu" || EU_BODIES.has(a.id) || countryActor.has(a.country)) return;
    countryActor.set(a.country, "c-" + a.country); // a country that had no circle yet
  });
  const home = new Map(actors.map(a => [a.id, a.type === "country" || a.id === "eu" ? a.id : EU_BODIES.has(a.id) ? "eu" : countryActor.get(a.country)]));
  const fold = id => home.get(id) || id;
  people = actors.filter(a => a.type !== "country" && a.id !== "eu").map(a => ({ name: a.name, type: a.type, code: EU_BODIES.has(a.id) ? "EU" : a.country }));
  links.forEach(l => { l.from = fold(l.from); l.to = fold(l.to); });
  inner = links.filter(l => l.from === l.to);
  links = links.filter(l => l.from !== l.to);
  events.forEach(e => { e.actors = [...new Set(e.actors.map(fold))]; });
  const made = [...countryActor].filter(([, id]) => id.startsWith("c-")).map(([c, id]) => ({ id, name: cname(c), type: "country", country: c }));
  actors = actors.filter(a => a.type === "country" || a.id === "eu").concat(made);
}
// Ukraine in its borders of 1991: the map file draws Crimea with Russia, so the page moves it to Ukraine.
if (world) {
  try {
    const gs = world.objects.countries.geometries, ru = gs.find(g => +g.id === 643), ua = gs.find(g => +g.id === 804);
    const polys = g => (g.type === "Polygon" ? [g.arcs] : g.arcs);
    const isCrimea = arcs => {
      const [lon, lat] = d3.geoCentroid(topojson.feature(world, { type: "Polygon", arcs }));
      return lon > 32.4 && lon < 36.8 && lat > 44.2 && lat < 46.3;
    };
    const crimea = polys(ru).filter(isCrimea);
    if (crimea.length) {
      ru.type = "MultiPolygon"; ru.arcs = polys(ru).filter(a => !crimea.includes(a));
      const merged = topojson.mergeArcs(world, polys(ua).concat(crimea).map(arcs => ({ type: "Polygon", arcs })));
      ua.type = merged.type; ua.arcs = merged.arcs;
    }
  } catch (err) { /* keep the map as it is */ }
}

const A = new Map(actors.map(a => [a.id, a]));
const codeOf = id => (A.get(id) ? A.get(id).country : id);
const actorOf = new Map(actors.map(a => [a.country, a.id])); // country code -> its entry in the data
const SC = new Map(siteCountries.map(c => [c.key, c]));      // every country that the articles mention
const codeOfSite = new Map(), siteOfCode = new Map();        // country of the site <-> country code
siteCountries.forEach(c => { const code = Object.keys(C).find(k => cname(k) === c.name); if (code) { codeOfSite.set(c.key, code); siteOfCode.set(code, c); } });
// A chosen place is a country code ("SK"), or "s:" and the key of a country that only the articles mention ("s:616").
const placeName = p => (p.startsWith("s:") ? (SC.get(p.slice(2)) || {}).name : cname(p));
const placeArts = p => { const c = p.startsWith("s:") ? SC.get(p.slice(2)) : siteOfCode.get(p); return c ? c.arts : []; };
const STEPS = [[0, "0"], [1, "1–4"], [5, "5–19"], [20, "20–49"], [50, "50+"]];
const stepOf = n => (n >= 50 ? 4 : n >= 20 ? 3 : n >= 5 ? 2 : n >= 1 ? 1 : 0);

// Flags. Four of them are pictures, because their drawings are very large files.
const PNG = new Set(["ES", "HR", "MD", "RS"]);
const flagUrl = c => (BUNDLE && BUNDLE.flags[c.toLowerCase()]) || `${BASE}vendor/flags/${c.toLowerCase()}.${PNG.has(c) ? "png" : "svg"}`;
const flag = c => (C[c] ? `<img class="fl" src="${flagUrl(c)}" alt="">` : "");
{ // a flag that did not load is asked for again, three times at most
  const again = new WeakMap();
  document.addEventListener("error", ev => {
    const img = ev.target; if (!(img instanceof Element) || !/^(img|image)$/i.test(img.tagName)) return;
    const at = img.tagName === "IMG" ? "src" : "href", base = (img.getAttribute(at) || "").split("?")[0], n = (again.get(img) || 0) + 1;
    if (n > 3 || !base || base.startsWith("data:")) return;
    again.set(img, n); setTimeout(() => img.setAttribute(at, `${base}?${n}`), 300 * n);
  }, true);
}

// =========================================================================
// 4 DATES
// =========================================================================
const today = new Date(), Y0 = 2021;
const startOf = s => { const p = s.split("-").map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); };
const nice = s => { const p = s.split("-"); return p.length === 1 ? p[0] : p.length === 2 ? `${MONTHS[+p[1] - 1]} ${p[0]}` : `${+p[2]} ${MONTHS[+p[1] - 1]} ${p[0]}`; };
const when = e => (e.date_text ? e.date_text[0].toUpperCase() + e.date_text.slice(1) : nice(e.date)) + (e.planned ? " (planned)" : "");
events.forEach(e => {
  // One rule for an event with only a year: it counts at the end of that year, when it is sure that it happened.
  e.yearOnly = e.date.length === 4;
  e.t0 = e.yearOnly ? new Date(+e.date, 11, 31) : startOf(e.date);
  if (!e.planned && e.t0 > today) e.t0 = today;
  e.year = e.t0.getFullYear();
  e.codes = new Set([...e.place, ...e.actors.map(codeOf)]);
});
links.concat(inner).forEach(l => {
  l.t0 = l.start ? startOf(l.start) : new Date(1900, 0, 1); l.t1 = l.end ? startOf(l.end) : null;
  l.a = codeOf(l.from); l.b = codeOf(l.to); l.key = `${l.a}|${l.b}|${l.means}`;
});
const evById = new Map(events.map(e => [e.id, e])), linkById = new Map(links.concat(inner).map(l => [l.id, l]));
const YN = Math.max(2027, today.getFullYear(), d3.max(events, e => e.year)); // the last year of the time control
const NM = (YN - Y0 + 1) * 12;                                               // its number of months
const clampM = i => Math.max(0, Math.min(NM - 1, i));
const NOW_I = clampM((today.getFullYear() - Y0) * 12 + today.getMonth());
const monthStart = i => new Date(Y0, i, 1);
const monthName = i => `${MONTHS[i % 12]} ${Y0 + Math.floor(i / 12)}`;
const isoMonth = i => `${Y0 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, "0")}`;
const monthOf = e => clampM((e.year - Y0) * 12 + e.t0.getMonth());
const evOrder = [...events].sort((a, b) => a.t0 - b.t0 || a.yearOnly - b.yearOnly || (a.id < b.id ? -1 : 1)); // the one order used everywhere
const perMonth = d3.range(NM).map(() => []);
evOrder.forEach(e => { if (e.year >= Y0) perMonth[monthOf(e)].push(e); });
const firstArticle = d3.min(AR.values(), a => a.date) || "";

// =========================================================================
// 5 STATE
// =========================================================================
const VIEWS = ["map", "timeline", "list"]; // an old link to the removed view "network" opens the map
const state = {
  mode: "start",          // start, tour (a story), explore
  view: "map", i: NOW_I,  // i = chosen month, counted from January 2021
  sel: null,              // what the panel shows: { type: country | sitecountry | event | link | arc, id }
  about: "",              // the chosen place; it stays the subject of timeline, list and event buttons
  caption: null,          // the current event
  story: null, step: 0, left: null, preview: null,
  means: new Set(MEANS), mapWorld: false, allArrows: false, allYears: false,
  flat: false,            // phone: the sheet of the chosen country is folded away, its text stands below the time control
  open: new Set(),        // parts of the panel that show all their rows
  lang: "en"
};
const cutoff = () => monthStart(state.i + 1);
const artsOf = list => { const t = isoMonth(state.i) + "-99"; return list.filter(a => a.date < t); };
const reached = e => e.t0 < cutoff();                                                            // the chosen date has come to this event
const live = l => l.t0 < cutoff() && (!l.t1 || l.t1 >= monthStart(state.i));                     // the influence exists at the chosen date
const touches = x => !state.about || (x.codes ? x.codes.has(state.about) : x.a === state.about || x.b === state.about);
const eventsOf = p => evOrder.filter(e => e.codes.has(p) && reached(e) && !e.planned).reverse(); // newest first; used for every count
const plannedOf = p => evOrder.filter(e => e.planned && (!p || e.codes.has(p)));
const evList = () => evOrder.filter(touches);
function currentIndex(list) {
  if (state.caption) { const k = list.findIndex(e => e.id === state.caption); if (k >= 0) return k; }
  let k = -1; list.forEach((e, n) => { if (reached(e)) k = n; });
  return k;
}
// A shape, a flag, a name in a text and the search box all mean the same country.
function sameChoice(sel) {
  if (!sel) return null;
  if (sel.type === "actor") return A.has(sel.id) ? { type: "country", id: A.get(sel.id).country } : null;
  if (sel.type === "sitecountry" && codeOfSite.has(sel.id)) return { type: "country", id: codeOfSite.get(sel.id) };
  return sel;
}
const isPlace = s => !!s && (s.type === "country" || s.type === "sitecountry");
const placeOf = s => (s.type === "country" ? s.id : "s:" + s.id);

// =========================================================================
// 6 LANGUAGE OF THE ARTICLE LINKS
// =========================================================================
// The reader's language when the site has that version of the article, else the English article with a note. Nothing is hidden.
const SITE = "https://resurgamhub.org";
const LANGS = Object.assign(Object.create(null), { en: "English", ua: "Українська", de: "Deutsch", fr: "Français", es: "Español", sk: "Slovenčina" });
const langOf = v => { v = String(v || "").toLowerCase().slice(0, 2); if (v === "uk") v = "ua"; return LANGS[v] ? v : ""; };
let PAGE_LANG = langOf(query.get("lang")) || "en";
const START_LANG = PAGE_LANG; // the language in the address of the page; the site can change PAGE_LANG later
state.lang = PAGE_LANG;
function artUrl(a) {
  const full = AR.get(a.id) || a, lang = state.lang, has = lang !== "en" && !!full.path && (full.languages || []).includes(lang);
  return { has: lang === "en" || has, url: has ? `${SITE}/${lang}/${(full.lang_paths && full.lang_paths[lang]) || full.path}` : a.url || full.url };
}
function artLink(a) {
  const { url, has } = artUrl(a);
  return `<a href="${esc(url)}" target="_blank" rel="noopener" hreflang="${!has ? "en" : state.lang === "ua" ? "uk" : state.lang}">${esc(a.title.trim())}</a>${has ? "" : " (in English)"}`;
}
const srcLinks = x => x.sources.map(artLink).join("; ");
const FORMAT = { analytics: "Analytics", explainer: "Explainers", digest: "Digests", blog: "Blogs", research: "Research" }; // the type of an article, as on the site

// =========================================================================
// 7 SMALL DRAWINGS
// =========================================================================
const CH = `<svg class="ch" viewBox="0 0 8 12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m1.5 1 5 5-5 5"/></svg>`;
const CHL = `<svg class="ch" viewBox="0 0 8 12" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m6.5 1-5 5 5 5"/></svg>`;
const X = `<svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m1 1 12 12M13 1 1 13"/></svg>`;
const glyph = (m, dashed, w = 40) => {
  const c = m ? `var(--m-${m})` : "currentColor";
  return `<svg class="glyph" width="${w}" height="12" viewBox="0 0 ${w} 12" aria-hidden="true"><path d="M0 6H${w - 9}" stroke="${c}" stroke-width="3" fill="none"${dashed ? ' stroke-dasharray="7 4"' : ""}/><path d="M${w} 6 ${w - 11} .5v11z" fill="${c}"/></svg>`;
};
const kindTag = m => `<span class="kind"><i style="background:var(--m-${m})"></i>${MEAN_TEXT[m][0]}</span>`;
const badge = x => (x.status === "review" ? `<span class="badge" title="The author has not checked this text yet">waiting for review</span>` : "");
let sayT = null;
const say = t => { clearTimeout(sayT); sayT = setTimeout(() => { $("say").textContent = t; }, 120); }; // one short sentence for a screen reader

const tip = $("tip");
function showTip(ev, html) {
  if (ev.pointerType === "touch" || matchMedia("(hover: none)").matches) return;
  tip.innerHTML = html; tip.style.display = "block";
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.max(6, Math.min(innerWidth - w - 6, ev.clientX + 14)) + "px";
  tip.style.top = (ev.clientY + h + 24 > innerHeight ? ev.clientY - h - 12 : ev.clientY + 18) + "px";
}
const hideTip = () => { tip.style.display = "none"; };

// =========================================================================
// 8 THE MAP
// =========================================================================
const app = $("app"), mapBox = $("mapBox"), strip = $("strip"), col = $("col"), bar = $("bar"), key = $("key"), alt = $("alt");
$("msg").hidden = true; app.hidden = false;
const svg = d3.select(mapBox).append("svg").attr("class", "world").attr("role", "group");
const defs = svg.append("defs");
defs.html(`<linearGradient id="fade"><stop offset="0" style="stop-color:var(--page)"/><stop offset="1" style="stop-color:var(--page);stop-opacity:0"/></linearGradient>
  <clipPath id="round" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>`);
const proj = d3.geoNaturalEarth1().fitSize([1000, 520], { type: "Sphere" }), geoPath = d3.geoPath(proj);
const gWorld = svg.append("g"), gFade = svg.append("g").style("pointer-events", "none"), gEuro = svg.append("g"),
  gArrows = svg.append("g").attr("class", "arrows"), gLeads = svg.append("g").attr("aria-hidden", "true"), gNodes = svg.append("g");
gFade.append("rect").attr("height", 4000).attr("fill", "var(--page)");
gFade.append("rect").attr("height", 4000).attr("width", 48).attr("fill", "url(#fade)");
gWorld.attr("aria-hidden", "true"); gFade.attr("aria-hidden", "true");
let shapes = gWorld.selectAll("path.none"), isles = shapes;
if (world) {
  gWorld.append("path").attr("class", "land").attr("d", geoPath(topojson.feature(world, world.objects.land)));
  const feats = topojson.feature(world, world.objects.countries).features.map(f => ({ d: geoPath(f), c: SC.get(String(f.id ?? f.properties.name)) })).filter(x => x.c);
  feats.forEach(x => { x.c.outline = x.d; });
  shapes = gWorld.append("g").selectAll("path").data(feats).join("path").attr("class", "ctry").attr("data-s", 0).attr("d", x => x.d);
  gWorld.append("path").attr("class", "edges").attr("d", geoPath(topojson.mesh(world, world.objects.countries, (a, b) => a !== b)));
  isles = gWorld.append("g").selectAll("circle").data(siteCountries.filter(c => !c.shape && c.key !== "EU").map(c => ({ c }))).join("circle").attr("class", "ctry isle").attr("data-s", 0)
    .attr("cx", x => proj([x.c.lon, x.c.lat])[0]).attr("cy", x => proj([x.c.lon, x.c.lat])[1]);
}
const gPicked = gWorld.append("g"), farName = svg.append("text").attr("class", "farname").attr("aria-hidden", "true");
const land = d3.selectAll([...shapes.nodes(), ...isles.nodes()]);
const placeOfShape = x => codeOfSite.get(x.c.key) || "s:" + x.c.key;
land.on("pointermove", (ev, x) => showTip(ev, placeTip(placeOfShape(x)))).on("pointerleave", hideTip)
  .on("click", (ev, x) => select({ type: "sitecountry", id: x.c.key }));
const placeFacts = p => {
  const n = C[p] ? eventsOf(p).length : 0, m = artsOf(placeArts(p)).length;
  return [C[p] ? plural(n, "event") : "", noArts ? "" : plural(m, "article")].filter(Boolean).join(", ");
};
const placeTip = p => `<b>${esc(placeName(p))}</b><br>${placeFacts(p)} up to ${monthName(state.i)}`;

// The part of the map that no text covers.
let homeK = 1, V = { l: 0, t: 0, r: 800, b: 500, w: 800, h: 500, cx: 400, cy: 250 }, W = 800, H = 500;
let ZB = null; // the place of the zoom buttons: no flag may lie under them
function measure() {
  const m = mapBox.getBoundingClientRect(); if (!m.width) return; // the map is not shown now
  W = Math.max(300, m.width); H = Math.max(200, m.height);
  let l = 0, t = 0, r = W, b = H;
  if (WIDE.matches) {
    l = parseFloat(getComputedStyle(app).gridTemplateColumns) + 40;
    b = H - strip.offsetHeight - key.offsetHeight; t = state.mode === "explore" ? 64 : 0;
  } else b = H - key.offsetHeight;
  gFade.attr("display", WIDE.matches ? null : "none");
  if (WIDE.matches) { gFade.select("rect").attr("width", l - 48); gFade.select("rect:last-child").attr("x", l - 48.5); }
  V = { l, t, r, b, w: r - l, h: b - t, cx: (l + r) / 2, cy: (t + b) / 2 };
  const z = $("zoom").getBoundingClientRect(); ZB = z.width ? { x: z.left - m.left, y0: z.top - m.top, y1: z.bottom - m.top } : null;
  svg.attr("viewBox", `0 0 ${W} ${H}`); homeK = homeT(false).k;
  const s = proj([0, 0]); // the whole earth, with room around it
  zoom.scaleExtent([Math.min(V.w / 1000, V.h / 520) * .9, homeK * 7]).translateExtent([[s[0] - 1100, s[1] - 700], [s[0] + 1100, s[1] + 700]]);
}

// =========================================================================
// 9 CAMERA
// =========================================================================
let T = d3.zoomIdentity, glide = null, camAuto = true; // camAuto: the reader has not moved the map
let wheelT = 0, settleT = null;                          // the reader moves the map by hand until this moment
let mapHeld = false;                                   // a click in the map lets the wheel zoom it, until the pointer leaves
// On a page that scrolls, the wheel and one finger move the page. The map takes them only when the reader asks for it.
const pageScrolls = () => FRAMED || !WIDE.matches;
const zoom = d3.zoom().filter(ev => {
  if (ev.type === "wheel") {
    if (!pageScrolls() || ev.ctrlKey || ev.metaKey || mapHeld) return true;
    hint("Click the map first, then the wheel zooms it."); return false;
  }
  if (ev.type.startsWith("touch") && ev.touches.length < 2) return !pageScrolls() && state.mode === "explore";
  return !ev.button;
}).on("zoom", ev => {
  if (ev.sourceEvent) { glide = null; camAuto = false; hideTip(); wheelT = performance.now() + 250; clearTimeout(settleT); settleT = setTimeout(kick, 270); }
  T = ev.transform; placeWorld(); kick();
});
svg.call(zoom).on("dblclick.zoom", null);
svg.on("click.hold", () => { mapHeld = true; }).on("pointerleave.hold", () => { mapHeld = false; });
{ // one finger that moves sideways on the map: say how to move it
  let p = null;
  const node = svg.node();
  node.addEventListener("touchstart", ev => { p = ev.touches.length === 1 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
  node.addEventListener("touchmove", ev => {
    if (!p || !pageScrolls() || state.mode !== "explore" || ev.touches.length > 1) return;
    const dx = Math.abs(ev.touches[0].clientX - p[0]), dy = Math.abs(ev.touches[0].clientY - p[1]);
    if (dx > 24 && dx > dy) { hint("Use two fingers to move the map."); p = null; }
  }, { passive: true });
}
const touchRule = () => svg.style("touch-action", pageScrolls() || state.mode !== "explore" ? "pan-x pan-y" : "none");
let hintT = null;
function hint(text, ms = 1800) { const h = $("hint"); h.textContent = text; h.classList.add("on"); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove("on"), ms); }

function placeWorld() { gWorld.attr("transform", T); isles.attr("r", 3 / T.k); }
function setT(t) { T = t; svg.node().__zoom = t; placeWorld(); }
const at = c => proj([C[c][1], C[c][2]]);
function fit(pts, { px = 90, py = 70, max = Infinity, min = 0, pr = 0 } = {}) {
  const [x0, x1] = d3.extent(pts, p => p[0]), [y0, y1] = d3.extent(pts, p => p[1]);
  const k = Math.max(min, Math.min(max, (V.w - pr - 2 * px) / Math.max(x1 - x0, .5), (V.h - 2 * py) / Math.max(y1 - y0, .5)));
  return d3.zoomIdentity.translate(V.cx - pr / 2 - k * (x0 + x1) / 2, V.cy - k * (y0 + y1) / 2).scale(k);
}
const EUROPE = () => { const tight = V.w < 640; return [proj([tight ? -10 : -11, tight ? 61.5 : 62]), proj([tight ? 45 : 52, tight ? 35 : 33])]; }; // a small picture shows a little less sea
function homeT(w = state.mapWorld) {
  return w ? fit([[30, proj([0, 82])[1]], [990, proj([0, -56])[1]]], { px: 0, py: 6 }) : fit(EUROPE(), { px: 0, py: 0 });
}
const inEurope = c => { const [, lon, lat] = C[c]; return lon > -12 && lon < 53 && lat > 32 && lat < 66; };
function glideTo(t, dur = 700) {
  if (calm() || !dur) { glide = null; setT(t); kick(); return; }
  const mid = tr => [(V.cx - tr.x) / tr.k, (V.cy - tr.y) / tr.k, V.w / tr.k], ip = d3.interpolateZoom.rho(1.1)(mid(T), mid(t));
  glide = { t0: performance.now(), dur, at: u => { if (u >= 1) return t; const [x, y, w] = ip(u), k = V.w / w; return d3.zoomIdentity.translate(V.cx - k * x, V.cy - k * y).scale(k); } };
  kick();
}
// Where the camera looks for what is chosen now.
function aim(dur) {
  camAuto = true;
  const p = picked(), home = homeT();
  if (state.mode === "start" || !p.focus.length) {
    const sc = state.mode === "explore" && state.sel && state.sel.type === "sitecountry" ? SC.get(state.sel.id) : null;
    return glideTo(sc ? fit([proj([sc.lon, sc.lat])], { max: homeK * (state.mapWorld ? .5 : .8) }) : home, dur);
  }
  if (state.mapWorld) return glideTo(home, dur);
  let near = [...new Set([...p.focus, ...arrowList(p).flatMap(d => [d.a, d.b])])].filter(inEurope);
  if (!near.length) near = p.focus;
  // one country: it stays near the middle; its partners decide how wide the picture is
  const small = V.w < 640, single = p.focus.length === 1;
  glideTo(fit(near.map(at), {
    pr: ZB ? W - ZB.x - (WIDE.matches ? 24 : 0) : 0, px: small ? 48 : V.w < 760 ? 76 : 120, py: small ? 40 : 86,
    max: homeK * (single && near.length < 2 ? 1.5 : state.mode === "tour" ? 1.9 : 1.6), min: homeK * .9
  }), dur);
}
function zoomBy(f) {
  const e = zoom.scaleExtent(), k = Math.max(e[0], Math.min(e[1], T.k * f)), r = k / T.k;
  camAuto = false; glideTo(d3.zoomIdentity.translate(V.cx - (V.cx - T.x) * r, V.cy - (V.cy - T.y) * r).scale(k), 260);
}
$("zoom").addEventListener("click", ev => {
  const z = ev.target.closest("button"); if (!z) return;
  if (z.dataset.z === "home") aim(500); else zoomBy(z.dataset.z === "in" ? 1.6 : 1 / 1.6);
});

// =========================================================================
// 10 FLAGS AND ARROWS
// =========================================================================
// What is in the light now: focus = chosen places; want = which arrows to draw; extra = arrows of a story; trail = arrows of earlier steps.
function picked() {
  const s = state.sel, none = { focus: [], want: null, extra: [], trail: [], one: null, keep: null };
  const near = (a, b) => d => (d.a === a && d.b === b) || (d.a === b && d.b === a);
  const country = c => ({ ...none, focus: [c], want: d => d.a === c || d.b === c, one: c });
  if (state.mode === "start") {
    const st = stories.find(x => x.id === state.preview); if (!st) return none;
    return { ...none, extra: st.steps.map(p => linkById.get(p.sel.id)).filter(Boolean), focus: storyFlags(st) };
  }
  if (state.mode === "tour") {
    const trail = curStory().steps.slice(0, state.step).map(p => linkById.get(p.sel.id)).filter(l => l && !(s && s.id === l.id));
    if (s && s.type === "link") { const l = linkById.get(s.id); return { ...none, focus: [...new Set([l.a, l.b])], extra: [l], trail: trail.filter(x => x.key !== l.key) }; }
    if (s && s.type === "event") return { ...none, focus: [...evById.get(s.id).codes].filter(c => C[c]), trail };
    return s && s.type === "country" ? country(s.id) : { ...none, trail };
  }
  if (s && s.type === "country") return country(s.id);
  if (s && s.type === "arc") { const [a, b] = s.id.split("|"); return { ...none, focus: [a, b], want: near(a, b), keep: s.id }; }
  if (s && s.type === "link") { const l = linkById.get(s.id); return l.a === l.b ? { ...none, focus: [l.a], extra: [l] } : { ...none, focus: [l.a, l.b], want: near(l.a, l.b), keep: l.key }; }
  if (s && s.type === "event") { const cs = evById.get(s.id).codes; return { ...none, focus: [...cs].filter(c => C[c]), want: d => cs.has(d.a) && cs.has(d.b) }; }
  if (s && s.type === "sitecountry") return none;
  if (state.about && C[state.about]) return country(state.about);
  return state.allArrows ? { ...none, want: () => true } : none;
}
function arrowList(p) {
  const by = new Map();
  const put = (l, trail) => {
    const d = by.get(l.key) || { key: l.key, a: l.a, b: l.b, means: l.means, ls: [] };
    if (!d.ls.includes(l)) d.ls.push(l);
    d.trail = trail; by.set(l.key, d);
  };
  if (p.want) links.filter(l => live(l) && C[l.a] && C[l.b] && p.want(l) && (state.means.has(l.means) || p.keep === l.key)).forEach(l => put(l, false));
  p.trail.forEach(l => { if (!by.has(l.key)) put(l, true); });
  p.extra.forEach(l => put(l, false));
  const list = [...by.values()].sort((x, y) => d3.min(x.ls, l => l.t0) - d3.min(y.ls, l => l.t0) || (x.key < y.key ? -1 : 1)), n = {};
  list.slice().sort((x, y) => (x.key < y.key ? -1 : 1)).forEach(d => { const q = [d.a, d.b].sort().join("|"); n[q] = (n[q] || 0) + 1; d.bend = .1 + .1 * n[q]; });
  return list;
}

const R = 13, nodes = new Map(); // country code -> its flag on the map
const nameW = new Map();
const textW = (() => { // width of a name, measured once
  const cx = document.createElement("canvas").getContext("2d"), m = nameW;
  return t => { if (!m.has(t)) { cx.font = "700 12px Manrope, system-ui, sans-serif"; m.set(t, cx.measureText(t).width); } return m.get(t); };
})();
let hidWas = null, far = null, farXY = null; // far: a chosen country that only the articles mention
let nodeList = [], arrowData = [], lit = new Set(), focusSet = new Set(), capCodes = new Set(), hotKey = null, opened = false, restT = null;
function updateMap({ delay = 0 } = {}) {
  const p = picked(), list = arrowList(p), now = performance.now();
  // shades of the countries
  if (opened) land.attr("data-s", x => stepOf(artsOf(x.c.arts).length));
  focusSet = new Set(p.focus); lit = new Set([...p.focus, ...list.flatMap(d => [d.a, d.b])]);
  far = state.mode === "explore" && state.sel && state.sel.type === "sitecountry" ? SC.get(state.sel.id) || null : null;
  farXY = far ? proj([far.lon, far.lat]) : null; farName.text(far ? far.name : "").classed("on", !!far);
  svg.classed("focus", focusSet.size > 0 || !!far);
  land.classed("lit", x => { const code = codeOfSite.get(x.c.key); return code ? lit.has(code) : x.c === far; })
    .classed("chosen", x => (far ? x.c === far : !!p.one && codeOfSite.get(x.c.key) === p.one));
  const outline = (far ? [far] : p.focus.map(c => siteOfCode.get(c))).filter(c => c && c.outline);
  gPicked.selectAll("path").data(outline, c => c.key).join(
    en => en.append("path").attr("class", "picked").attr("d", c => c.outline).attr("opacity", 0).call(s => s.transition().duration(calm() ? 0 : 300).attr("opacity", 1)),
    up => up, ex => ex.interrupt().remove());

  // flags: every country with an event or an influence up to the date
  const seen = new Set([...evOrder.filter(e => reached(e)).flatMap(e => [...e.codes]), ...links.filter(live).flatMap(l => [l.a, l.b]), ...lit]);
  const cur = state.caption ? evById.get(state.caption) : null;
  capCodes = new Set(cur ? [...cur.codes].filter(c => C[c]) : []);
  capCodes.forEach(c => seen.add(c));
  nodeList = Object.keys(C).filter(c => seen.has(c)).map(c => {
    if (!nodes.has(c)) nodes.set(c, { code: c, base: at(c), ox: 0, oy: 0, lx: 0, ly: 24, fresh: true, side: 1, weight: placeArts(c).length + 20 * evOrder.filter(e => e.codes.has(c)).length });
    return nodes.get(c);
  });
  nodeList.forEach(n => { n.mates = new Set(p.focus.length || (state.allArrows && !state.mapWorld) ? list.filter(d => d.a === n.code || d.b === n.code).map(d => (d.a === n.code ? d.b : d.a)) : []); }); // flags joined by an arrow keep room for it
  hidWas = null;
  const en = gNodes.selectAll("g.node:not(.gone)").data(nodeList, n => n.code).join(
    enter => {
      const g = enter.append("g").attr("class", "node off").attr("role", "button").attr("tabindex", -1)
        .on("pointermove", (ev, n) => showTip(ev, placeTip(n.code))).on("pointerleave", hideTip)
        .on("click", (ev, n) => select({ type: "country", id: n.code })).on("keydown", nodeKeys).on("focus", (ev, n) => showNode(n));
      g.append("circle").attr("r", 20).attr("fill", "transparent");
      const body = g.append("g").attr("class", "in");
      body.append("circle").attr("class", "kb-bed").attr("r", R + 9);
      body.append("circle").attr("class", "kb").attr("r", R + 5);
      body.append("circle").attr("class", "bed").attr("r", R + 1);
      body.append("image").attr("href", n => flagUrl(n.code)).attr("x", 1 - R).attr("y", 1 - R).attr("width", 2 * R - 2).attr("height", 2 * R - 2).attr("clip-path", "url(#round)");
      body.append("circle").attr("class", "ring").attr("r", R);
      body.append("path").attr("class", "away").attr("d", "M-3 -4 1 0 -3 4");
      body.append("text").text(n => cname(n.code));
      g.each(function () { requestAnimationFrame(() => requestAnimationFrame(() => this.classList.remove("off"))); });
      return g;
    },
    up => up,
    exit => exit.classed("gone off", true).each(function (n) { nodes.delete(n.code); setTimeout(() => this.remove(), 380); }));
  en.classed("dim", n => (focusSet.size > 0 || !!far) && !lit.has(n.code)).classed("pick", n => focusSet.has(n.code) || capCodes.has(n.code))
    .attr("aria-pressed", n => focusSet.has(n.code)).attr("aria-label", n => `${placeName(n.code)}, ${placeFacts(n.code)}`);
  if (!gNodes.select('g.node:not(.gone)[tabindex="0"]').size()) en.filter((n, i) => i === 0).attr("tabindex", 0);

  // arrows
  const old = new Map(gArrows.selectAll("g.arrow:not(.gone)").data().map(d => [d.key, d])); let k = 0;
  list.forEach(d => { const o = old.get(d.key); d.rt = o ? o.rt : { p: calm() ? 1 : 0, bend: d.bend, t0: now + delay + Math.min(900, 110 * k++), s: [] }; });
  const many = list.filter(d => !d.trail).length > 16;
  const live2 = gArrows.selectAll("g.arrow:not(.gone)").data(list, d => d.key).join(
    enter => {
      const g = enter.append("g").attr("class", "arrow").attr("aria-hidden", "true")
        .on("pointermove", ev => { const d = nearest(ev); if (!d) return; setHot(d.key); showTip(ev, arrowTip(d)); })
        .on("pointerleave", () => { setHot(null); hideTip(); })
        .on("click", ev => { const d = nearest(ev); hideTip(); if (d) select(d.a === d.b ? { type: "link", id: d.ls[0].id } : { type: "arc", id: d.key }); });
      ["case", "line", "flow", "tip", "hit"].forEach(c => g.append("path").attr("class", c));
      g.append("text").attr("class", "kname").text(d => MEAN_TEXT[d.means][0]);
      if (calm()) g.style("opacity", 0).transition().duration(200).style("opacity", 1).on("end", function () { this.style.opacity = null; });
      return g;
    },
    up => up,
    exit => exit.classed("gone", true).each(function () { setTimeout(() => this.remove(), 320); }));
  live2.classed("trail", d => d.trail).classed("dash", d => !!p.one && d.b === p.one && d.a !== d.b).classed("flows", d => !many && !d.trail)
    .classed("named", d => !d.trail && (p.keep === d.key || (state.mode === "tour" && !p.one)))
    .each(function (d) {
      const c = `var(--m-${d.means})`, g = d3.select(this), h = 8 + (d.w = Math.min(5.4, 3.2 + .8 * (d.ls.length - 1)) + (p.keep === d.key ? 1.6 : 0) - (d.trail ? .8 : 0) - (many ? 1 : 0)) * 1.5;
      d.head = h;
      const dash = this.classList.contains("dash");
      g.select(".case").attr("stroke-width", d.w + 4);
      g.select(".line").attr("stroke", c).attr("stroke-width", d.w).attr("stroke-dasharray", dash ? "9 6" : null);
      g.select(".flow").attr("stroke-width", dash ? 0 : Math.max(1.8, d.w * .56));
      g.select(".tip").style("fill", c).attr("d", `M0,0L${-h},${h * .52}L${-h * .78},0L${-h},${-h * .52}Z`);
    });
  arrowData = list; hotKey = null; gArrows.classed("has-hot", false).classed("rest", false);
  clearTimeout(restT); restT = setTimeout(() => gArrows.classed("rest", true), 12000); // the moving dots rest after a while
  drawKey(p, list); drawNote();
  svg.attr("aria-label", `Map of ${state.mapWorld ? "the world" : "Europe"}, ${monthName(state.i)}. ${plural(nodeList.length, "flag")}, ${plural(list.length, "arrow")}. Use the arrow keys to move between the flags and Enter to choose one. The List view holds the same facts as text.`);
  kick();
}
const arrowTip = d => (d.a === d.b ? `<b>Inside ${the(d.a)}${esc(cname(d.a))}</b><br>${MEAN_TEXT[d.means][1]}` : `<b>${The(d.a)}${esc(cname(d.a))} has influence on ${the(d.b)}${esc(cname(d.b))}</b><br>through ${MEAN_TEXT[d.means][1]}`);
function setHot(k) {
  if (k === hotKey) return; hotKey = k;
  gArrows.classed("has-hot", !!k && arrowData.length > 1 && arrowData.some(d => d.key === k)).selectAll("g.arrow").classed("hot", d => d.key === k);
}
// Arrows can lie close together: a click takes the arrow whose line is nearest, not the one that was drawn last.
function nearest(ev) {
  const m = mapBox.getBoundingClientRect(), x = ev.clientX - m.left, y = ev.clientY - m.top;
  let best = null, low = 18 * 18;
  arrowData.forEach(d => d.rt.s.forEach((q, i, s) => {
    if (!i) return; const [ax, ay] = s[i - 1], dx = q[0] - ax, dy = q[1] - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
    const e = (ax + u * dx - x) ** 2 + (ay + u * dy - y) ** 2 + (d.trail ? 40 : 0);
    if (e < low) { low = e; best = d; }
  }));
  return best;
}
function nodeKeys(ev, n) {
  if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); return select({ type: "country", id: n.code }); }
  if (ev.key === "+" || ev.key === "=" || ev.key === "-") { ev.preventDefault(); return zoomBy(ev.key === "-" ? 1 / 1.6 : 1.6); }
  const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[ev.key]; if (!dir) return;
  ev.preventDefault(); ev.stopPropagation();
  const best = d3.least(nodeList.filter(m => m !== n && !m.hid && !m.cov && (m.x - n.x) * dir[0] + (m.y - n.y) * dir[1] > 4), m => {
    const dx = m.x - n.x, dy = m.y - n.y; return dx * dir[0] + dy * dir[1] + 2.2 * (Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]));
  });
  if (best) focusNode(best.code);
}
function focusNode(code) {
  const g = gNodes.selectAll("g.node:not(.gone)"), el = g.filter(m => m.code === code).node(); if (!el) return false;
  g.attr("tabindex", m => (m.code === code ? 0 : -1)); el.focus({ preventScroll: true }); return true;
}
function showNode(n) { // a flag that gets the focus outside the picture is brought into it
  if (!byKey || n.x === undefined || (n.x > V.l && n.x < V.r - 20 && n.y > V.t + 20 && n.y < V.b - 10)) return;
  camAuto = false; glideTo(d3.zoomIdentity.translate(V.cx - T.k * n.base[0], V.cy - T.k * n.base[1]).scale(T.k), 400);
}
// A ring runs out from the place of an event, twice.
function pulse(codes) {
  if (calm()) return;
  gNodes.selectAll("g.node:not(.gone)").filter(n => codes.has(n.code)).each(function () {
    [0, 420].forEach(wait => d3.select(this).insert("circle", ":first-child").attr("class", "pulse").attr("r", R).attr("opacity", 0).transition().delay(wait).duration(10).attr("opacity", 1)
      .transition().duration(690).ease(d3.easeCubicOut).attr("r", 46).attr("opacity", 0).attr("stroke-width", 1).remove());
  });
}

// World view: Europe is small there, so one frame stands for its flags. A click goes to Europe.
let plateText = "", plateW = 0;
const euro = gEuro.append("g").attr("class", "euro no").attr("role", "button").on("click", toEurope).on("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toEurope(); } });
euro.append("rect").attr("class", "frame"); euro.append("rect").attr("class", "plate").attr("height", 30); euro.append("text");
function toEurope() { state.mapWorld = false; refresh({ push: true }); aim(700); if (byKey) focusNode((nodeList[0] || {}).code); }

// ---- the clock ----
let clock = null, last = 0;
function kick() { if (!clock) { last = performance.now(); clock = d3.timer(tick); } }
function tick() {
  const now = performance.now(), dt = Math.min(60, now - last); last = now; let busy = false;
  if (glide) { const u = Math.min(1, (now - glide.t0) / glide.dur); setT(glide.at(d3.easeCubicInOut(u))); if (u >= 1) glide = null; else busy = true; }
  if (frame(now, dt)) busy = true;
  if (!busy) { clock.stop(); clock = null; }
}
const lerp = (o, k, to, f) => { const d = to - o[k]; if (Math.abs(d) < .12 || f >= 1) { o[k] = to; return false; } o[k] += d * f; return true; };
function frame(now, dt) {
  let busy = false;
  const S = Math.max(.7, Math.min(1, .7 + .3 * (T.k / homeK - .4) / .4)) * (V.w < 480 ? .88 : 1), r = R * S, f = calm() ? 1 : 1 - Math.exp(-dt / 70), m = r + 10;
  const tiny = state.mode === "explore" && T.k < homeK * .62; // the flags of Europe do not fit any more
  const apart = focusSet.size ? 40 : V.w < 480 ? 12 : 24; // room for an arrow between two flags
  // 1. Flags: the true place, or the edge of the picture when the country lies outside it; then flags are pushed apart.
  const all = nodeList; all.forEach(n => { n.hid = !lit.has(n.code) && !capCodes.has(n.code) && ((tiny && inEurope(n.code)) || (V.w < 480 && focusSet.size > 0)); }); // a phone shows only the partners of a chosen country
  const list = all.filter(n => !n.hid);
  list.forEach((n, i) => {
    n.tx = T.applyX(n.base[0]); n.ty = T.applyY(n.base[1]); n.bx = n.tx; n.by = n.ty; n.dock = false;
    if ((lit.has(n.code) && (focusSet.size || !inEurope(n.code))) || capCodes.has(n.code)) {
      const x = Math.max(V.l + (WIDE.matches ? -14 : m + 6), Math.min(V.r - m - 4, n.tx)), y = Math.max(V.t + m + 6, Math.min(V.b - m - 8, n.ty));
      if (Math.hypot(x - n.tx, y - n.ty) > 1) { n.dock = true; n.bx = x; n.by = y; n.ang = Math.atan2(n.ty - y, n.tx - x); }
    }
    // no flag is cut by the edge of the picture or lies under the zoom buttons
    if (!n.dock && camAuto && n.tx > (WIDE.matches ? V.l - 20 : 0) && n.tx < V.r && n.ty > V.t && n.ty < V.b) {
      n.bx = Math.max(WIDE.matches ? -1e4 : r + 4, Math.min(V.r - r - 4, n.tx)); n.by = Math.max(V.t + r + 4, Math.min(V.b - r - 3, n.ty));
    }
    if (ZB && camAuto && (!focusSet.size || lit.has(n.code)) && n.bx > ZB.x - r - 8 && n.by > ZB.y0 - r - 6 && n.by < ZB.y1 + r + 6) n.bx = ZB.x - r - 8;
    n.px = n.bx + i * .01; n.py = n.by - i * .013;
  });
  for (let it = 0; it < 46; it++) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], b = list[j], dx = b.px - a.px, dy = b.py - a.py, d = Math.hypot(dx, dy) || .01, gap = 2 * r + (a.mates.has(b.code) ? apart : 5) - d;
      if (gap > 0) { const ux = dx / d * gap / 2, uy = dy / d * gap / 2; a.px -= ux; a.py -= uy; b.px += ux; b.py += uy; }
    }
    if (it < 40) list.forEach(n => { n.px += (n.bx - n.px) * .06; n.py += (n.by - n.py) * .06; });
  }
  list.forEach(n => {
    const g = n.fresh ? 1 : f; busy = lerp(n, "ox", n.px - n.bx, g) || busy; busy = lerp(n, "oy", n.py - n.by, g) || busy;
    n.x = n.bx + n.ox; n.y = n.by + n.oy;
  });
  // 2. Arrows.
  const pts = [], way = [], heads = []; // points under the arrows, and the boxes of their heads: names and faded flags keep away from them
  gArrows.selectAll("g.arrow").each(function (d) {
    const rt = d.rt, a = nodes.get(d.a), b = nodes.get(d.b), gone = this.classList.contains("gone"); if (!a || !b || a.x === undefined || b.x === undefined) return;
    if (rt.p < 1 && !gone) { if (now >= rt.t0) rt.p = Math.min(1, rt.p + dt / 620); busy = true; }
    if (Math.abs(d.bend - rt.bend) > .002) { rt.bend += (d.bend - rt.bend) * f; busy = true; } else rt.bend = d.bend;
    const g = curve(a, b, rt.bend, d.a === d.b, r), L = g.len * d3.easeCubicInOut(rt.p);
    const line = g.upTo(Math.max(0, L - d.head * .72)), end = g.at(L), back = g.at(Math.max(0, L - d.head * .8)), [e0, e1, e2, e3, e4, e5] = this.children;
    [e0, e1, e2, e4].forEach(el => el.setAttribute("d", line));
    e3.setAttribute("transform", `translate(${end[0]},${end[1]}) rotate(${Math.atan2(end[1] - back[1], end[0] - back[0]) * 180 / Math.PI})`);
    e3.style.opacity = rt.p > .02 ? 1 : 0; this.classList.toggle("done", rt.p >= 1);
    if (gone) return;
    rt.s = d3.range(0, 1.01, .0625).map(u => g.at(g.len * u));
    rt.s.forEach((q, i) => { way.push(q); if (i > 1) pts.push(q); });
    if (!d.trail) { const [x, y] = g.at(g.len - d.head / 2), h = d.head * .6 + 2; heads.push({ x0: x - h, x1: x + h, y0: y - h, y1: y + h }); }
    if (this.classList.contains("named")) { // the kind of influence in words, outside the bow of the arrow
      const mid = g.at(g.len / 2), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, D = Math.hypot(mid[0] - cx, mid[1] - cy) || 1, ux = (mid[0] - cx) / D, uy = (mid[1] - cy) / D, w = textW(MEAN_TEXT[d.means][0]);
      const off = d.w / 2 + 6 + w / 2 * Math.abs(ux) + 7 * Math.abs(uy); // far enough that no corner of the words touches the line
      const x = Math.max(V.l + w / 2 + 6, Math.min(V.r - w / 2 - 6, mid[0] + ux * off)), y = mid[1] + uy * off;
      e5.setAttribute("x", x); e5.setAttribute("y", y); e5.setAttribute("text-anchor", "middle");
      for (let q = -w / 2; q <= w / 2; q += 9) pts.push([x + q, y], [x + q, y + 5], [x + q, y - 5]);
    }
  });
  // 3. Names: above, below, right or left of the flag, where they cover the least; they slide to a better side.
  // A faded flag on an arrow, or under the name of the chosen country, steps aside.
  const fx = far ? T.applyX(farXY[0]) : 0, fy = far ? T.applyY(farXY[1]) : 0, fw = far ? textW(far.name) * 1.17 / 2 + r + 4 : 0;
  if (far) farName.attr("x", fx).attr("y", fy);
  all.forEach(n => {
    n.cov = !n.hid && !lit.has(n.code) && !capCodes.has(n.code)
      && ((focusSet.size > 0 && way.some(q => Math.hypot(q[0] - n.x, q[1] - n.y) < r + 7)) || (!!far && Math.abs(n.x - fx) < fw && Math.abs(n.y - fy) < r + 12));
  });
  const box = list.filter(n => !n.cov).map(n => ({ n, x0: n.x - r - 3, x1: n.x + r + 3, y0: n.y - r - 2, y1: n.y + r + 2 }));
  const ov = (a, b) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
  const away = (n, c) => Math.hypot(Math.max(c.x0 - n.x, 0, n.x - c.x1), Math.max(c.y0 - n.y, 0, n.y - c.y1)); // from a flag to the nearest edge of a name
  const order = far ? [] : list.filter(n => !n.cov && (!focusSet.size || lit.has(n.code)) && n.x > V.l - 40 && n.x < V.r + 40)
    .sort((a, b) => focusSet.has(b.code) - focusSet.has(a.code) || lit.has(b.code) - lit.has(a.code) || b.weight - a.weight), named = new Set(), labs = new Map();
  for (let round = 0; round < 3; round++) order.forEach(n => {
    const w = textW(cname(n.code)) + 6, sx = r + 6 + w / 2;
    const spots = [[0, -(r + 11)], [0, r + 12], [sx, 0], [-sx, 0], [w / 2 - 8, r + 12], [8 - w / 2, r + 12], [w / 2 - 8, -(r + 11)], [8 - w / 2, -(r + 11)], [sx - 3, -r + 1], [3 - sx, -r + 1], [sx - 3, r - 1], [3 - sx, r - 1]];
    if (focusSet.has(n.code)) spots.push([0, -(r + 24)], [0, r + 25], [w / 2 + 4, r + 25], [-w / 2 - 4, r + 25], [w / 2 + 4, -(r + 24)], [-w / 2 - 4, -(r + 24)]); // the chosen country may stand a little further from its flag
    const cand = spots.map(([dx, dy], i) => {
      const x = n.x + dx, in2 = Math.max(V.l + 4 + w / 2, Math.min(V.r - 4 - w / 2, x)), push = Math.abs(in2 - x); // no name is cut by the edge of the picture
      if (push < r * 2 + w) dx += in2 - x;
      return { dx, dy, own: i * 3 + push, x0: n.x + dx - w / 2, x1: n.x + dx + w / 2, y0: n.y + dy - 7, y1: n.y + dy + 7 };
    });
    const keep = glide || now < wheelT ? 600 : 24; let best = 0, low = Infinity; // while the map moves, a name stays on its side of the flag
    cand.forEach((c, i) => {
      const mine = away(n, c);
      let cost = c.own - (n.side === i ? keep : 0), other = false;
      box.forEach(o => { cost += 12 * ov(c, o); if (o.n !== n && away(o.n, c) < mine - 1) other = true; });
      if (other) cost += 70; // it would read as the name of a neighbour
      labs.forEach((o, k) => { if (k !== n) cost += 4 * ov(c, o); });
      cost += (Math.max(0, V.l + 4 - c.x0) + Math.max(0, c.x1 - V.r + 4)) * 14 + (Math.max(0, V.t + 4 - c.y0) + Math.max(0, c.y1 - V.b + 4)) * 60;
      if (ZB) cost += 3 * ov(c, { x0: ZB.x, x1: ZB.x + 44, y0: ZB.y0, y1: ZB.y1 });
      heads.forEach(q => { cost += (focusSet.size ? 6 : .3) * ov(c, q); });
      if (focusSet.size) pts.forEach(q => { if (q[0] > c.x0 - 3 && q[0] < c.x1 + 3 && q[1] > c.y0 - 3 && q[1] < c.y1 + 3) cost += 45; });
      if (cost < low) { low = cost; best = i; }
    });
    n.side = best; labs.delete(n);
    const hides = box.some(o => o.n !== n && ov(cand[best], o) > 110); // no free place: better no name than a name on the flag of another country
    const show = focusSet.has(n.code) || (!hides && (low < 110 || (n.code === "EU" && !tiny) || (!tiny && focusSet.size && lit.has(n.code)))); if (show) labs.set(n, cand[best]);
    if (round < 2) return;
    const c = cand[best], g = n.fresh ? 1 : f; busy = lerp(n, "lx", c.dx, g) || busy; busy = lerp(n, "ly", c.dy, g) || busy;
    if (show) named.add(n.code);
  });
  gNodes.selectAll("g.node").each(function (n) {
    this.classList.toggle("under", !!n.hid || !!n.cov || (WIDE.matches && n.x < V.l - 24)); if (n.hid || n.x === undefined) return;
    n.fresh = false; this.setAttribute("transform", `translate(${n.x},${n.y}) scale(${S})`);
    const t = this.querySelector("text"); t.setAttribute("transform", `scale(${1 / S})`); t.setAttribute("x", n.lx); t.setAttribute("y", n.ly); t.classList.toggle("no", !named.has(n.code));
    this.classList.toggle("dock", n.dock); if (n.dock) this.querySelector(".away").setAttribute("transform", `rotate(${n.ang * 180 / Math.PI}) translate(${R + 7},0)`);
  });
  const hidNow = all.filter(n => n.hid || n.cov).map(n => n.code).join();
  if (hidNow !== hidWas) { // the Tab key never stops at a flag that is not shown
    hidWas = hidNow; const g = gNodes.selectAll("g.node:not(.gone)"), open = g.filter(n => !n.hid && !n.cov);
    g.filter(n => n.hid || n.cov).attr("tabindex", -1);
    if (open.size() && !open.filter(function () { return this.getAttribute("tabindex") === "0"; }).size()) open.node().setAttribute("tabindex", 0);
  }
  // 4. A thin line leads from a moved flag to its real place.
  gLeads.selectAll("g").data(list.filter(n => !n.dock && !n.cov && !(WIDE.matches && n.x < V.l - 24) && Math.hypot(n.x - n.tx, n.y - n.ty) > 5), n => n.code)
    .join(e => { const g = e.append("g").attr("class", "lead"); g.append("line"); g.append("circle").attr("r", 2.2); return g; })
    .classed("lit", n => lit.has(n.code)).each(function (n) {
      const [l, c] = this.children; l.setAttribute("x1", n.tx); l.setAttribute("y1", n.ty); l.setAttribute("x2", n.x); l.setAttribute("y2", n.y); c.setAttribute("cx", n.tx); c.setAttribute("cy", n.ty);
    });
  // 5. The frame round Europe in the World view.
  const framed = tiny && !focusSet.size && !arrowData.length; euro.classed("no", !framed).attr("tabindex", framed ? 0 : -1);
  if (framed) {
    const [p, q] = EUROPE(), x0 = Math.max(V.l + 2, T.applyX(p[0])), y0 = T.applyY(p[1]), x1 = T.applyX(q[0]), y1 = T.applyY(q[1]);
    const text = `${V.w < 480 ? "Europe" : "Europe and nearby"}: ${all.filter(n => inEurope(n.code)).length} flags ›`;
    if (text !== plateText) { plateText = text; plateW = Math.ceil(euro.select("text").text(text).node().getComputedTextLength()) + 24; euro.select(".plate").attr("width", plateW); }
    const px = Math.min(x0, (ZB ? ZB.x - 6 : V.r) - plateW);
    euro.attr("aria-label", "Go to Europe").select(".frame").attr("x", x0).attr("y", y0).attr("width", Math.max(0, x1 - x0)).attr("height", Math.max(0, y1 - y0));
    euro.select(".plate").attr("x", px).attr("y", y0 - 30); euro.select("text").attr("x", px + 12).attr("y", y0 - 15);
  }
  return busy;
}
// The way of an arrow: a bow between two flags, or a loop round one flag for influence inside a country.
function curve(a, b, bend, loop, R) {
  if (loop) {
    const r = R + 13, a0 = -2.5, sweep = 5.1, p = t => { const q = a0 + sweep * t; return [a.x + r * Math.cos(q), a.y + r * Math.sin(q)]; }, len = r * sweep;
    return { len, at: s => p(s / len), upTo: s => `M${p(0)}A${r},${r} 0 ${sweep * s / len > Math.PI ? 1 : 0} 1 ${p(s / len)}` };
  }
  const dx = b.x - a.x, dy = b.y - a.y, cx = (a.x + b.x) / 2 - dy * bend, cy = (a.y + b.y) / 2 + dx * bend;
  const d1 = Math.hypot(cx - a.x, cy - a.y) || 1, d2 = Math.hypot(b.x - cx, b.y - cy) || 1, r1 = Math.min(R + 1, d1 * .4), r2 = Math.min(R + 3, d2 * .4);
  const p0 = [a.x + (cx - a.x) / d1 * r1, a.y + (cy - a.y) / d1 * r1], p1 = [cx, cy], p2 = [b.x - (b.x - cx) / d2 * r2, b.y - (b.y - cy) / d2 * r2];
  const q = t => { const u = 1 - t; return [u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]; };
  const N = 18, tab = [0]; let prev = p0; // a small table: length of the way up to each point
  for (let i = 1; i <= N; i++) { const c = q(i / N); tab.push(tab[i - 1] + Math.hypot(c[0] - prev[0], c[1] - prev[1])); prev = c; }
  const len = tab[N], param = s => { if (s <= 0) return 0; if (s >= len) return 1; let i = 1; while (tab[i] < s) i++; return (i - 1 + (s - tab[i - 1]) / (tab[i] - tab[i - 1])) / N; };
  return { len, at: s => q(param(s)), upTo: s => { const t = param(s); return `M${p0}Q${[p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t]} ${q(t)}`; } };
}

// ---- the key: what the colours mean; the kinds of influence are buttons that hide and show their arrows ----
key.innerHTML = `<div class="src">Source: <a href="${SITE}" target="_blank" rel="noopener">resurgamhub.org</a></div><div class="kinds" role="group" aria-label="Kinds of influence on the map" hidden></div>
  <div class="shade"${noArts ? " hidden" : ""}><div class="kt">Articles about a country</div><div class="seg">${STEPS.map((s, i) => `<span><i${i ? "" : ' class="none"'} style="background:var(--${i ? "s" + i : "land"})"></i>${s[1]}</span>`).join("")}</div></div>
  <button type="button" class="sq ask" id="askBtn" aria-expanded="false" aria-controls="help" aria-label="How to read the map" title="How to read the map">?</button>`;
$("help").innerHTML = `<h2>How to read the map</h2><ul>
  <li>${flag("SK")}<span>A flag is a country with events. Click it, and the country turns yellow.</span></li>
  <li>${glyph("energy", false, 44)}<span>An arrow shows who has influence on whom. Its colour is the kind of influence.</span></li>
  <li>${glyph("", true, 44)}<span>When you choose a country: a full line goes out from it, a broken line comes in.</span></li>
  <li><svg width="40" height="12" viewBox="0 0 40 12" aria-hidden="true"><path d="M2 6h26" stroke="currentColor"/><path d="M29 1h10v10H29z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg><span>In the timeline one square is one event. An empty square means that only the year is known.</span></li>
  <li${noArts ? " hidden" : ""}><span class="sw4">${[1, 2, 3, 4].map(i => `<i style="background:var(--s${i})"></i>`).join("")}</span><span>The blue of a country shows how many articles speak about it.</span></li>
  <li><b>?</b><span>“Waiting for review” means: the author has not checked this text yet.</span></li></ul>`;
function openHelp(open) { $("help").hidden = !open; app.classList.toggle("helping", open); $("askBtn").setAttribute("aria-expanded", open); }
$("askBtn").addEventListener("click", () => openHelp($("help").hidden));
let kindsHtml = "";
function drawKey(p, list) {
  const box = key.querySelector(".kinds"), n = new Map();
  if (state.mode === "explore") { if (p.want) links.filter(l => live(l) && C[l.a] && C[l.b] && p.want(l)).forEach(l => n.set(l.means, (n.get(l.means) || 0) + 1)); }
  else if (state.mode === "start") list.forEach(d => n.set(d.means, 0));
  const html = MEANS.filter(m => n.has(m)).map(m => (state.mode === "explore"
    ? `<button type="button" data-kind="${m}" aria-pressed="${state.means.has(m)}" title="Hide or show">${glyph(m, false, 30)}${MEAN_TEXT[m][0]} <small>${n.get(m)}</small></button>`
    : `<span>${glyph(m, false, 30)}${MEAN_TEXT[m][0]}</span>`)).join("");
  if (html === kindsHtml) return;
  kindsHtml = html; const h = key.offsetHeight, on = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.kind : null;
  box.innerHTML = html; box.hidden = !html; key.classList.toggle("full", !!html);
  if (on && box.querySelector(`[data-kind="${on}"]`)) box.querySelector(`[data-kind="${on}"]`).focus();
  if (key.offsetHeight !== h) measure();
}
key.addEventListener("click", ev => { const b = ev.target.closest("[data-kind]"); if (b) toggleKind(b.dataset.kind); });
function toggleKind(m) { if (state.means.has(m)) state.means.delete(m); else state.means.add(m); refresh(); say(`${MEAN_TEXT[m][0]}: ${state.means.has(m) ? "shown" : "hidden"}.`); }
// One line on the map when it would raise a question.
function drawNote() {
  const box = $("mapNote"), first = firstArticle ? nice(firstArticle.slice(0, 7)) : "";
  const text = incomplete ? `Some files did not load. <button type="button" class="lk" id="reload">Try again</button>`
    : state.mode === "explore" && first && isoMonth(state.i) < firstArticle.slice(0, 7) ? `The articles of the site begin in ${first}. Before that the countries have no colour, only events.` : "";
  if (box.dataset.t !== text) { box.dataset.t = text; box.innerHTML = text; } box.hidden = !text;
}
$("mapNote").addEventListener("click", ev => { if (ev.target.id === "reload") location.reload(); });

// =========================================================================
// 11 STORIES
// =========================================================================
// A download copy says how old it is and where the newest map is.
const COPY = BUNDLE ? `Copy of ${esc(BUNDLE.made)}${BUNDLE.note ? ` (${esc(BUNDLE.note)})` : ""}${BUNDLE.online ? `. <a href="${esc(BUNDLE.online)}" target="_blank" rel="noopener">Newest map</a>` : ""}` : "";
const stepDate = p => p.date_text || nice(p.date); // date_text: when the thing itself is older than the map
const curStory = () => stories.find(s => s.id === state.story);
function storyFlags(st) {
  const cs = new Set();
  st.steps.forEach(p => { const l = linkById.get(p.sel.id), e = evById.get(p.sel.id); (l ? [l.a, l.b] : e ? [...e.codes] : [p.sel.id]).forEach(c => { if (C[c]) cs.add(c); }); });
  return [...cs];
}
function drawStart() {
  col.innerHTML = `<div class="start enter"><div class="sec first">Influence map</div>
    <h1>This map shows how countries influence each other.</h1>
    <p>${stories.length ? "Choose a story. The map will guide you through it, step by step. Or look around on your own." : "Choose a country to see its arrows and its articles."}</p>
    <button type="button" class="main-btn go" data-go="explore">Explore the map ${CH}</button>
    <div class="meta"><button type="button" class="txt-btn p-only" data-go="explore">Explore the map ${CH}</button><span>Source</span><a href="${SITE}" target="_blank" rel="noopener"><b>resurgamhub.org</b></a>${noArts ? "" : `<span class="w-only"><b data-n="${AR.size}">${AR.size}</b> articles</span>`}<span class="w-only"><b data-n="${events.length}">${events.length}</b> events</span>${COPY ? `<span>${COPY}</span>` : ""}</div></div>`;
  strip.innerHTML = `<h2 class="vh">Stories</h2><ol class="cards enter">` + stories.map((s, i) => {
    const y = s.steps.map(p => /\d{4}/.exec(p.date_text || p.date)[0]), span = y[0] === y[y.length - 1] ? y[0] : `${y[0]}–${y[y.length - 1]}`;
    return `<li><button type="button" class="card" data-story="${esc(s.id)}" aria-labelledby="st${i}" aria-describedby="si${i}"><span class="cbar"><i></i></span>
      <span class="cflags">${storyFlags(s).slice(0, 6).map(flag).join("")}</span><span class="ct" id="st${i}">${esc(s.title)}</span><span class="ci" id="si${i}">${esc(s.intro)}</span>
      <span class="cfoot"><span class="meta"><b>${s.steps.length} steps</b><span>${span}</span>${badge(s)}</span><span class="sq">${CH}</span></span></button></li>`;
  }).join("") + `</ol><button type="button" class="main-btn go p-only" data-go="explore">Explore the map ${CH}</button>`;
  countUp(col);
  // Pointing at a story shows its arrows on the map behind it.
  let wait = null;
  const look = id => { clearTimeout(wait); wait = setTimeout(() => { if (state.mode === "start" && state.preview !== id) { state.preview = id; updateMap(); } }, id ? 90 : 160); };
  strip.querySelectorAll(".card").forEach(b => {
    b.addEventListener("pointerenter", ev => { if (ev.pointerType !== "touch") look(b.dataset.story); }); b.addEventListener("pointerleave", () => look(null));
    b.addEventListener("focus", () => { if (byKey) look(b.dataset.story); }); b.addEventListener("blur", () => look(null));
  });
}
function drawTour() {
  const st = curStory(), n = stories.indexOf(st);
  col.innerHTML = `<div class="tour"><div class="tour-top"><button type="button" class="back" data-go="start">${CH}All stories</button><div class="meta"><span>Story ${n + 1} of ${stories.length}</span>${badge(st)}</div></div>
    <div class="tour-name">${esc(st.title)}</div><div class="tour-body"></div>
    <div class="tour-nav"><button type="button" class="sq" id="stBack" aria-label="Back">${CHL}</button><button type="button" class="main-btn act" id="stNext"></button><button type="button" class="txt-btn" id="stAlt"></button></div></div>`;
  strip.innerHTML = `<ol class="steps">${st.steps.map((p, i) => `<li><button type="button" class="step" data-step="${i}"><span class="sbar"><i></i></span><b>${i + 1}</b><span class="d">${esc(stepDate(p))}</span><span class="t">${esc(p.title)}</span></button></li>`).join("")}</ol>`;
  $("stBack").addEventListener("click", () => goStep(state.step - 1));
  $("stNext").addEventListener("click", () => goStep(state.step + 1));
  $("stAlt").addEventListener("click", () => {
    if (state.step === curStory().steps.length - 1) goTour(stories[(stories.indexOf(curStory()) + 1) % stories.length].id, 0); else goExplore(true);
  });
}
function drawStep(dir) {
  const st = curStory(), n = state.step, p = st.steps[n], l = linkById.get(p.sel.id), e = evById.get(p.sel.id), end = n === st.steps.length - 1;
  let who = "", why = "", src = [];
  if (l && l.a !== l.b) { who = `${flag(l.a)}${glyph(l.means, false, 46)}${flag(l.b)}`; why = `${The(l.a)}${esc(cname(l.a))} has influence on ${the(l.b)}${esc(cname(l.b))} through ${MEAN_TEXT[l.means][1]}`; src = l.sources; }
  else if (l) { who = `${flag(l.a)}<span>Inside ${the(l.a)}${esc(cname(l.a))}: ${MEAN_TEXT[l.means][1]}</span>`; src = l.sources; }
  else if (e) { who = [...e.codes].filter(c => C[c]).map(c => `${flag(c)}<span>${esc(cname(c))}</span>`).join(""); src = e.sources; }
  else {
    const c = p.sel.id, near = perMonth[state.i].filter(x => x.codes.has(c)), seen = new Set();
    who = `${flag(c)}<span>${esc(cname(c))} and all its arrows</span>`;
    const out = links.filter(l => live(l) && l.a === c), inn = links.filter(l => live(l) && l.b === c), name = the(c) + esc(cname(c));
    why = (out.length ? `<span class="dir">${glyph("", false)}${The(c)}${esc(cname(c))} has influence on others</span>` : "") + (inn.length ? `<span class="dir">${glyph("", true)}Others have influence on ${name}</span>` : "")
      + `<span class="chips">${MEANS.filter(m => out.concat(inn).some(l => l.means === m)).map(kindTag).join("")}</span>`;
    (near.length ? near : eventsOf(c)).flatMap(x => x.sources).forEach(a => { if (!seen.has(a.url) && src.length < 2) { seen.add(a.url); src.push(a); } });
  }
  const fresh = document.createElement("div"); fresh.className = "tour-body " + (dir < 0 ? "bwd" : "fwd"); // a new node starts the entrance again
  fresh.innerHTML = `${n === 0 ? `<p class="intro p-only">${esc(st.intro)}</p>` : ""}<div class="big"><b aria-hidden="true">${n + 1}</b><span><strong>${esc(stepDate(p))}</strong>Step ${n + 1} of ${st.steps.length}</span></div><h2>${esc(p.title)}</h2><p class="tx">${esc(p.text)}</p>
    <div class="who">${who}</div>${why ? `<p class="why">${why}</p>` : ""}${src.length ? `<p class="read">Read the article: ${src.map(artLink).join("; ")}</p>` : ""}`;
  col.querySelector(".tour-body").replaceWith(fresh); fresh.addEventListener("scroll", moreBelow, { passive: true });
  $("stBack").setAttribute("aria-disabled", n === 0);
  $("stNext").innerHTML = (end ? "Explore the map" : "Next step") + CH;
  $("stAlt").innerHTML = end ? "Next story" : `Explore<span class="w-only">the map</span>`;
  strip.querySelectorAll(".step").forEach((b, i) => { b.classList.toggle("seen", i < n); if (i === n) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
  say(`Step ${n + 1} of ${st.steps.length}. ${p.title}. ${p.text}`);
}
function moreBelow() { const b = col.querySelector(".tour-body"); if (b) b.classList.toggle("goes-on", b.scrollHeight - b.clientHeight - b.scrollTop > 6); } // a soft edge: the text goes on below
function goStep(n, dir) {
  const st = curStory(); if (!st || n < 0) return;
  if (n >= st.steps.length) return goExplore(true);
  dir = dir ?? (n < state.step ? -1 : 1); state.step = n;
  const p = st.steps[n], [y, m] = p.date.split("-").map(Number);
  state.i = clampM((y - Y0) * 12 + (m || 1) - 1); state.sel = sameChoice(p.sel); state.about = ""; state.caption = state.sel.type === "event" ? state.sel.id : null;
  drawStep(dir); if (!WIDE.matches) measure(); moreBelow();
  updateMap({ delay: calm() ? 0 : 380 }); aim(700);
  const now = state.sel;
  if (now.type !== "link") setTimeout(() => { if (state.sel === now) pulse(now.type === "event" ? capCodes : new Set([now.id])); }, 480);
  saveHash();
}
function goTour(id, step = 0) {
  stop(); clearChoice(); state.means = new Set(MEANS);
  Object.assign(state, { preview: null, left: null, story: id, step, mapWorld: false, allArrows: false }); // a story always looks the same, whatever was set before
  setMode("tour"); goStep(step, 1); saveHash(true);
  if (byKey && ready) $("stNext").focus({ preventScroll: true });
}
function goStart() {
  const from = state.story; stop(); clearChoice(); state.means = new Set(MEANS);
  Object.assign(state, { preview: null, left: null, story: null, i: NOW_I, view: "map", allArrows: false, mapWorld: false, allYears: false });
  setMode("start"); updateMap(); aim(700); saveHash(true); if (!ready) return; say("Start page of the map.");
  if (byKey) (strip.querySelector(`[data-story="${from}"]`) || [...app.querySelectorAll('[data-go="explore"]')].find(b => b.offsetParent)).focus({ preventScroll: true });
}
function goExplore(keep) {
  stop();
  const st = curStory();
  if (!keep) clearChoice();
  if (state.sel && state.sel.type === "country") state.about = state.sel.id;
  state.left = st && state.step < st.steps.length - 1 ? { id: st.id, step: state.step } : null;
  state.story = null; state.preview = null; setMode("explore"); refresh({ push: true }); aim(700);
  if (state.sel && PHONE.matches) { focusHead(col.querySelector("h2")); bringMapUp(); } // the whole arrow stays in sight above the sheet
  else if (byKey) $("search").focus({ preventScroll: true });
}
function clearChoice() { state.sel = null; state.about = ""; state.caption = null; }

// =========================================================================
// 12 TIME AND PLAY
// =========================================================================
const PLAY = `<svg viewBox="0 0 14 16" aria-hidden="true"><path d="M1 1v14l12-7z" fill="currentColor"/></svg><span>Play</span>`, PAUSE = `<svg viewBox="0 0 14 16" aria-hidden="true"><path d="M1 1h4v14H1zM9 1h4v14H9z" fill="currentColor"/></svg><span>Pause</span>`;
const UNITS = `<span><i></i>one event</span><span><i class="yo"></i>only the year is known</span>`;
let hist = null, barsSeen = false; // the squares of the time control
function drawTime() {
  strip.innerHTML = `<div class="time"><h2 class="vh">Time</h2><div class="time-row">
      <button type="button" class="play" id="play" aria-label="Play the events in order">${PLAY}</button>
      <button type="button" class="sq" id="prevEv" aria-label="Previous event" title="Previous event">${CHL}</button>
      <button type="button" class="date" id="dateBtn" aria-expanded="false" aria-controls="picker" title="Choose a year and a month"><span></span><svg viewBox="0 0 12 8" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m1 1 5 5 5-5"/></svg></button>
      <button type="button" class="sq" id="nextEv" aria-label="Next event" title="Next event">${CH}</button>
      <button type="button" class="txt-btn today" id="today">Today</button>
      <button type="button" class="cap" id="cap"><span class="meta"></span><span class="tx"></span><i class="wait"></i></button>
      <div class="units">${UNITS}</div></div>
    <div class="hist" id="hist"><svg aria-hidden="true"></svg><div class="own" aria-hidden="true" hidden>All events<br>of all countries</div><input type="range" id="slider" min="0" max="${NM - 1}" step="1" aria-label="Month"></div>
    <div class="pop picker" id="picker" role="group" aria-label="Year and month" hidden></div></div>`;
  $("play").addEventListener("click", togglePlay); $("prevEv").addEventListener("click", () => stepEvent(-1)); $("nextEv").addEventListener("click", () => stepEvent(1));
  $("today").addEventListener("click", () => { goMonth(NOW_I); $("dateBtn").focus(); });
  $("cap").addEventListener("click", () => { const l = evList(), e = l[currentIndex(l)]; if (e) select({ type: "event", id: e.id }); });
  $("dateBtn").addEventListener("click", () => openPicker($("picker").hidden));
  const s = $("slider");
  s.addEventListener("input", () => goMonth(+s.value));
  s.addEventListener("keydown", ev => { const d = { PageUp: 12, PageDown: -12 }[ev.key]; if (d) { ev.preventDefault(); goMonth(clampM(state.i + d)); } });
  s.addEventListener("pointermove", ev => { const r = s.getBoundingClientRect(), i = clampM(Math.floor((ev.clientX - r.left) / r.width * NM)); showTip(ev, `<b>${monthName(i)}</b><br>${plural(perMonth[i].filter(touches).length, "event")}`); });
  s.addEventListener("pointerleave", hideTip);
  sizeTime();
}
// A new month from the slider or the calendar: an opened event belongs to its own month, so it closes.
function goMonth(i) {
  stop(); state.i = i; state.caption = null;
  if (state.sel && !isPlace(state.sel) && state.sel.type === "event") state.sel = backToPlace();
  refresh();
}
const backToPlace = () => (!state.about ? null : state.about.startsWith("s:") ? { type: "sitecountry", id: state.about.slice(2) } : { type: "country", id: state.about });
function sizeTime() {
  const box = $("hist"); if (!box) return;
  // Below the timeline both use the same scale, so one yellow mark runs through both.
  const line = state.view === "timeline" && !state.allYears && TL.box ? TL.box() : null, own = strip.querySelector(".time").getBoundingClientRect();
  box.style.marginLeft = line ? Math.max(0, line[0] - own.left) + "px" : ""; box.style.marginRight = line ? Math.max(0, own.right - line[1]) + "px" : "";
  box.querySelector(".own").hidden = !line || line[0] - own.left < 160;
  const w = box.clientWidth, h = box.clientHeight, cw = w / NM, foot = 20, ph = h - foot, max = d3.max(perMonth, d => d.length), uh = Math.min(11, (ph - 14) / max), bw = Math.max(2.6, Math.min(12, cw - 2.5)), thin = bw < 6;
  const s = d3.select(box).select("svg").attr("viewBox", `0 0 ${w} ${h}`); s.selectAll("*").remove(); box.style.setProperty("--thumb", cw + "px");
  const curW = Math.max(cw, 8); s.append("rect").attr("class", "cur").attr("width", curW).attr("height", ph);
  s.append("line").attr("class", "base").attr("x2", w).attr("y1", ph + .5).attr("y2", ph + .5);
  const tx = Math.min(w, (NOW_I + 1) * cw) + .5; // after today: planned
  if (NOW_I < NM - 1) { s.append("line").attr("class", "today-line").attr("x1", tx).attr("x2", tx).attr("y2", ph); if (w - tx > 58) s.append("text").attr("x", tx + 6).attr("y", 9).text("PLANNED"); }
  const units = perMonth.flatMap((es, i) => es.map((e, k) => ({ e, i, k }))), inset = thin ? 0 : .75;
  const u = s.selectAll("rect.u").data(units).join("rect").attr("class", d => "u" + (d.e.yearOnly ? " yo" : "")).attr("x", d => d.i * cw + (cw - bw) / 2 + (d.e.yearOnly ? inset : 0)).attr("width", d => bw - (d.e.yearOnly ? 2 * inset : 0))
    .attr("y", d => ph - 1 - (d.k + 1) * uh + (d.e.yearOnly ? .75 : 0)).attr("height", d => Math.max(1, uh - 1.8 - (d.e.yearOnly ? 1.5 : 0)));
  if (!calm() && !barsSeen) u.style("opacity", 0).transition().delay(d => 120 + d.i * 5).duration(220).style("opacity", 1).on("end", function () { this.style.opacity = null; });
  const every = w / (NM / 12) < 34 ? 2 : 1;
  d3.range(NM / 12).forEach(y => { const x = y * 12 * cw; s.append("line").attr("class", "tick").attr("x1", x + .5).attr("x2", x + .5).attr("y1", ph).attr("y2", ph + 6); if (y % every === 0) s.append("text").attr("class", "yr").datum(y).attr("x", x + 6).attr("y", h - 3).text(Y0 + y); });
  hist = { s, cw, curW, line: !!line }; barsSeen = true;
}
function updateTime() {
  if (state.mode !== "explore" || !hist) return;
  const list = evList(), k = currentIndex(list), e = list[k], place = state.about ? `${placeName(state.about)}: ` : "";
  $("slider").value = state.i; $("slider").setAttribute("aria-valuetext", `${monthName(state.i)}, ${plural(perMonth[state.i].filter(touches).length, "event")}`);
  $("dateBtn").firstElementChild.textContent = PHONE.matches ? `${MONTHS[state.i % 12].slice(0, 3)} ${Y0 + Math.floor(state.i / 12)}` : monthName(state.i);
  $("prevEv").setAttribute("aria-disabled", k <= 0); $("nextEv").setAttribute("aria-disabled", k >= list.length - 1);
  $("today").style.visibility = state.i === NOW_I ? "hidden" : ""; // its place stays free, so nothing moves
  $("play").setAttribute("aria-disabled", !canPlay(list));
  const cap = $("cap"), meta = list.length ? `<b>${esc(place)}${e ? `event ${k + 1} of ${list.length}` : "no events yet at this date"}</b>${e ? ` <span>${esc(when(e))}</span>` : ""}` : `<b>${esc(place)}no events on this map</b>`;
  if (cap.dataset.k !== meta) { cap.dataset.k = meta; cap.querySelector(".meta").innerHTML = meta; cap.querySelector(".tx").textContent = e ? e.text : ""; }
  cap.disabled = !e; cap.style.opacity = 1;
  hist.s.select(".cur").attr("x", state.i * hist.cw + (hist.cw - hist.curW) / 2);
  hist.s.selectAll("rect.u").classed("next", d => d.i > state.i).classed("on", d => d.i === state.i).classed("dim", d => !touches(d.e));
  hist.s.selectAll("text.yr").classed("now", y => y === Math.floor(state.i / 12));
  if (!$("picker").hidden) drawPicker();
  if (!filter.hidden) { const on = document.activeElement && document.activeElement.dataset.mean; drawFilter(); if (on) filter.querySelector(`[data-mean="${on}"]`).focus(); }
}
let pickYear = Y0;
function drawPicker() {
  $("picker").innerHTML = `<div class="yr"><button type="button" class="sq" data-y="-1" aria-label="The year before" ${pickYear <= Y0 ? "disabled" : ""}>${CHL}</button><span aria-live="polite">${pickYear}</span><button type="button" class="sq" data-y="1" aria-label="The next year" ${pickYear >= YN ? "disabled" : ""}>${CH}</button></div>
    <div class="months">${MONTHS.map((m, k) => { const i = (pickYear - Y0) * 12 + k, n = perMonth[i].filter(touches).length; return `<button type="button" data-m="${i}" aria-pressed="${i === state.i}" aria-label="${m} ${pickYear}, ${plural(n, "event")}">${m.slice(0, 3)}<small>${n ? plural(n, "event") : ""}</small></button>`; }).join("")}</div>${state.i === NOW_I ? "" : `<button type="button" class="txt-btn now-m p-only" data-m="${NOW_I}">Back to today</button>`}`;
}
function openPicker(open) {
  const p = $("picker"); if (!p) return; p.hidden = !open; $("dateBtn").setAttribute("aria-expanded", open);
  if (open) { stop(); pickYear = Y0 + Math.floor(state.i / 12); drawPicker(); if (byKey) p.querySelector('[aria-pressed="true"]').focus(); }
}
strip.addEventListener("click", ev => {
  const y = ev.target.closest("[data-y]"), m = ev.target.closest("[data-m]"), s = ev.target.closest("[data-step]"), c = ev.target.closest("[data-story]");
  if (y) { const d = y.dataset.y; pickYear += +d; drawPicker(); const b = $("picker").querySelector(`[data-y="${d}"]`); (b.disabled ? $("picker").querySelector("[data-m]") : b).focus(); }
  else if (m) { openPicker(false); goMonth(+m.dataset.m); $("dateBtn").focus(); }
  else if (s) goStep(+s.dataset.step); else if (c) goTour(c.dataset.story, 0);
});
// Play goes from event to event up to today. Quiet months pass quickly; each event waits long enough to be read.
let timer = null, cursor = 0, held = false;
function stop() {
  if (timer === null) return; clearTimeout(timer); timer = null;
  const b = $("play"); if (b) { b.innerHTML = PLAY; b.setAttribute("aria-label", "Play the events in order"); strip.querySelector(".wait").getAnimations().forEach(a => a.cancel()); }
}
function happen(e) { state.i = monthOf(e); state.caption = e.id; if (state.sel && state.sel.type === "event") state.sel = { type: "event", id: e.id }; refresh(); pulse(capCodes); say(`${when(e)}. ${e.text}`); }
function playStep() {
  if (held || (byKey && col.contains(document.activeElement))) { timer = setTimeout(playStep, 300); return; } // the pointer or the keyboard is in the text: the reader is still reading
  const list = evList(), e = list[cursor + 1];
  if (!e || e.planned || monthOf(e) > NOW_I) { state.i = Math.max(state.i, NOW_I); state.caption = null; stop(); refresh(); return; }
  if (monthOf(e) > state.i + 1) { state.i++; state.caption = null; refresh(); timer = setTimeout(playStep, calm() ? 0 : 160); return; }
  cursor++; happen(e);
  const ms = Math.max(2600, Math.min(5600, 1100 + 200 * e.text.split(" ").length));
  if (!calm()) strip.querySelector(".wait").animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: ms });
  timer = setTimeout(playStep, ms);
}
const canPlay = list => list.some(e => !e.planned && e.year >= Y0);
function togglePlay() {
  if (timer !== null) return stop();
  if (!canPlay(evList())) return say("No events to play.");
  if (state.sel && !isPlace(state.sel)) { state.sel = backToPlace(); aim(500); }
  const list = evList(), next = list[currentIndex(list) + 1];
  cursor = currentIndex(list);
  if (!next || next.planned || monthOf(next) > NOW_I) { cursor = list.findIndex(e => e.year >= Y0) - 1; state.i = 0; } // at the end: from the beginning again
  $("play").innerHTML = PAUSE; $("play").setAttribute("aria-label", "Pause"); held = false; timer = 0; playStep();
}
[strip, col].forEach(el => { el.addEventListener("pointerover", ev => { held = ev.pointerType === "mouse" && !!ev.target.closest(".cap .tx, .lead-ev"); }); el.addEventListener("pointerleave", () => { held = false; }); });
function stepEvent(dir) { const list = evList(), k = currentIndex(list) + dir; if (k < 0 || k >= list.length) return; stop(); happen(list[k]); }
document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
if (window.IntersectionObserver) new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting) stop(); }).observe(app);

// =========================================================================
// 13 CHOOSING
// =========================================================================
function select(sel) {
  sel = sameChoice(sel); if (!sel) return; hideTip(); stop(); openHelp(false);
  state.open = new Set(); state.sel = sel; state.preview = null; state.flat = false;
  // A chosen country stays the subject of the timeline, the list and the event buttons until the reader closes it.
  if (isPlace(sel)) state.about = placeOf(sel);
  if (sel.type === "event") {
    const e = evById.get(sel.id); state.caption = e.id;
    if (state.about && !e.codes.has(state.about)) state.about = ""; // an event of other countries ends the view of this one
    if (e.year >= Y0 && (state.view === "timeline" || !reached(e))) state.i = monthOf(e);
  }
  if (state.mode !== "explore") { const st = curStory(); state.left = st ? { id: st.id, step: state.step } : null; state.story = null; setMode("explore"); }
  refresh({ push: true }); aim(700); if (sel.type === "event") pulse(capCodes);
  focusHead(col.querySelector("h2"));
  if (isPlace(sel)) say(`${placeName(state.about)}. ${placeFacts(state.about)}.`);
  if (!WIDE.matches && state.view === "map") bringMapUp();
}
function closeChoice() {
  stop();
  const was = state.about, place = isPlace(state.sel) || !state.sel;
  if (app.classList.contains("sheet") && was) { // on a phone the first close only folds the sheet away: the arrows of the country and the time control are then both in sight
    if (!place) state.sel = backToPlace();
    state.flat = true; refresh({ push: true }); if (camAuto) aim(500);
    return byKey ? $("dateBtn").focus({ preventScroll: true }) : undefined;
  }
  if (place) clearChoice(); else state.sel = backToPlace();
  refresh({ push: true }); if (camAuto || state.sel) aim(600);
  if (byKey && !(place && was && state.view === "map" && focusNode(was))) $("search").focus({ preventScroll: true });
}
function bringMapUp() { // the picture stays in sight above the text
  const y = (PHONE.matches ? mapBox : bar).getBoundingClientRect().top;
  if (PHONE.matches ? Math.abs(y) > 4 : col.getBoundingClientRect().top > innerHeight * .76) scrollTo({ top: scrollY + y, behavior: smooth() });
}

// =========================================================================
// 14 THE PANEL
// =========================================================================
const placeBtn = c => `<button type="button" class="lk" data-place="${esc(c)}">${esc(cname(c))}</button>`;
const aboutRow = e => `<div class="about">${[...new Set([...e.actors.map(codeOf), ...e.place])].filter(c => C[c]).map(c => `<button type="button" data-place="${c}">${flag(c)}<span>${esc(cname(c))}</span></button>`).join("")}</div>`;
const readRow = x => `<p class="read">Read the article: ${srcLinks(x)}</p>`;
const eventHtml = e => `<article class="it${state.caption === e.id && !(state.sel && state.sel.type === "event") ? " on" : ""}"><div class="meta"><b>${esc(when(e))}</b>${badge(e)}</div><h4>${esc(e.text)}</h4>${aboutRow(e)}${readRow(e)}</article>`;
const linkMeta = (l, kind = true) => `<div class="meta">${kind ? kindTag(l.means) : ""}${l.start ? `<span>since ${l.start_estimated ? "about " : ""}${esc(nice(l.start))}</span>` : ""}${l.end ? `<span>until ${esc(nice(l.end))}</span>` : ""}${badge(l)}</div>`;
function linkHtml(l, bare) {
  const me = state.sel && state.sel.type === "country" ? state.sel.id : null, one = l.a === l.b;
  const title = one ? `Inside ${the(l.a)}${esc(cname(l.a))}` : me === l.a ? placeBtn(l.b) : me === l.b ? placeBtn(l.a) : `${The(l.a)}${placeBtn(l.a)} has influence on ${the(l.b)}${placeBtn(l.b)}`;
  return `<article class="it inf" data-key="${l.key}">${bare === true || (one && me) ? "" : `<div class="pair">${one ? flag(l.a) : `${flag(l.a)}${glyph(l.means, l.b === me, 40)}${flag(l.b)}`}<h4>${title}</h4></div>`}<p>${esc(l.text)}</p>${linkMeta(l, !(bare === true && state.sel.type === "arc"))}${readRow(l)}</article>`;
}
const head = (flags, title, meta, small) => `<header class="hd${flags ? "" : " plain"}">${flags}<div><h2${small ? ' class="sm"' : ""}>${title}</h2>${meta ? `<div class="meta">${meta}</div>` : ""}</div><button type="button" class="sq" id="closeSel" aria-label="${state.about && !isPlace(state.sel) && state.sel ? "Back to " + esc(placeName(state.about)) : "Close"}">${X}</button></header>`;
const sec = (t, first) => `<h3 class="sec${first ? " first" : ""}">${t}</h3>`;
const note = t => `<p class="note">${t}</p>`;
// A part of the panel: title with the full number, the first rows, and a button for the rest. Nothing is left out in silence.
function part(id, title, rows, n, first) {
  if (!rows.length) return "";
  const all = state.open.has(id) || rows.length <= n + 1, html = (all ? rows : rows.slice(0, n)).join("");
  return `<section data-part="${id}">${sec(`${title} (${rows.length})`, first)}${id.startsWith("art") ? `<ul class="arts">${html}</ul>` : html}${all ? "" : `<button type="button" class="more" data-open="${id}">Show all ${rows.length}</button>`}</section>`;
}
function byYear(list) { let y = null; return list.map(e => { const h = e.year === y ? "" : `<div class="yrs">${e.year}</div>`; y = e.year; return h + eventHtml(e); }); }
function artRow(a, used) {
  const full = AR.get(a.id) || a, who = (full.authors || []).map(x => x.name).join(", ");
  return `<li>${artLink(a)}<div class="meta">${a.date ? `<span>${esc(nice(a.date.slice(0, 10)))}</span>` : ""}${FORMAT[full.format] ? `<span>${FORMAT[full.format]}</span>` : ""}${who ? `<b>${esc(who)}</b>` : ""}${used ? "<span>used on the map</span>" : ""}</div></li>`;
}
function countryHtml(s) {
  const p = placeOf(s), code = s.type === "country" ? s.id : null, title = esc(placeName(p)), arts = artsOf(placeArts(p));
  const inText = (needsThe(placeName(p)) ? "the " : "") + title;
  const mine = f => (code ? links.filter(l => live(l) && f(l)) : []), out = mine(l => l.a === code), inn = mine(l => l.b === code), ins = code ? inner.filter(l => live(l) && l.a === code) : [];
  const ev = code ? eventsOf(code) : [], plan = code ? plannedOf(code) : [], used = new Map();
  [...out, ...inn, ...ins, ...ev, ...plan].forEach(x => x.sources.forEach(a => { if (!used.has(a.url)) used.set(a.url, a); }));
  const src = [...used.values()].sort((a, b) => ((a.date || "") < (b.date || "") ? 1 : -1));
  const stat = (n, t, to) => `<button type="button" data-to="${to}" ${n ? "" : "disabled"}><b data-n="${n}">${n}</b><span>${t}</span></button>`;
  const off = [...new Set([...out, ...inn].map(l => l.means))].filter(m => !state.means.has(m));
  let h = head(code ? flag(code) : "", title, `<span>Up to ${monthName(state.i)}</span>`);
  if (code) h += `<div class="stats">${stat(out.length, out.length === 1 ? "influence on others" : "influences on others", "out")}${stat(inn.length, inn.length === 1 ? "influence from others" : "influences from others", "in")}${stat(ev.length, ev.length === 1 ? "event" : "events", "ev")}${noArts ? "" : stat(arts.length, arts.length === 1 ? "article" : "articles", "art-all")}</div>`;
  if (code && out.length + inn.length && state.view === "map") h += `<div class="dirs">${out.length ? `<div>${glyph("", false)}${inText[0].toUpperCase() + inText.slice(1)} has influence on others</div>` : ""}${inn.length ? `<div>${glyph("", true)}Others have influence on ${inText}</div>` : ""}</div>`;
  if (off.length && state.view === "map") h += note(`Hidden on the map by your filter: ${off.map(m => MEAN_TEXT[m][0].toLowerCase()).join(", ")}. <button type="button" class="lk" data-all-kinds>Show them again</button>`);
  if (!src.length) h += note(`The map has no events and no influence for ${inText}${code ? " up to this date" : ""}.${arts.length ? " The articles about it are below." : ""}`);
  h += part("art-src", "Articles used", src.map(a => artRow(a)), 3, true);
  h += part("ins", "Inside the country", ins.map(l => linkHtml(l)), 3);
  h += part("out", "Influences on others", out.map(l => linkHtml(l)), 3);
  h += part("in", "Influences from others", inn.map(l => linkHtml(l)), 3);
  h += part("ev", "What happened", byYear(ev), 3);
  h += part("plan", "Planned", plan.map(eventHtml), 3);
  if (noArts) h += note(`The list of articles did not load. <button type="button" class="lk" data-reload>Try again</button>`);
  else if (arts.length) h += part("art-all", "All articles", arts.map(a => artRow(a, used.has(a.url))), 6, !src.length); else h += sec("All articles (0)") + note(`No article of the site speaks about ${inText} up to this date.`);
  return h;
}
function panelHtml() {
  const s = state.sel;
  if (!s) {
    const list = evOrder, cur = state.caption ? evById.get(state.caption) : null, plan = !!cur && cur.planned, past = list.filter(e => reached(e) && !e.planned).reverse();
    const from = cur && !plan ? Math.max(0, past.indexOf(cur)) : 0, up = plan ? [cur] : past.slice(from, from + 6), e = up[0];
    return sec(plan ? "Planned" : "What happened", true) + (e ? `<article class="lead-ev"><div class="meta"><b>${esc(when(e))}</b>${badge(e)}</div><h3>${esc(e.text)}</h3>${aboutRow(e)}${readRow(e)}</article>` + up.slice(1).map(eventHtml).join("") : note("Nothing yet at this date."));
  }
  if (s.type === "event") { const e = evById.get(s.id); return head(`<span class="duo-f">${[...e.codes].filter(c => C[c]).slice(0, 2).map(flag).join("")}</span>`, e.planned ? "Planned" : "What happened", "", true) + eventHtml(e); }
  if (s.type === "link") { const l = linkById.get(s.id); return head(`<span class="duo-f">${flag(l.a)}${l.a === l.b ? "" : flag(l.b)}</span>`, l.a === l.b ? `Inside ${the(l.a)}${esc(cname(l.a))}` : `${The(l.a)}${esc(cname(l.a))} has influence on ${the(l.b)}${esc(cname(l.b))}`, "", true) + linkHtml(l, true); }
  if (s.type === "arc") {
    const [a, b, m] = s.id.split("|"), ls = links.filter(l => live(l) && l.key === s.id), other = links.filter(l => live(l) && l.key !== s.id && ((l.a === a && l.b === b) || (l.a === b && l.b === a)));
    return head(`<span class="duo-f">${flag(a)}${flag(b)}</span>`, `${The(a)}${esc(cname(a))} has influence on ${the(b)}${esc(cname(b))}`, kindTag(m), true) + (ls.map(l => linkHtml(l, true)).join("") || note("This influence does not exist at the chosen date.")) + (other.length ? sec("Also between them") + other.map(l => linkHtml(l)).join("") : "");
  }
  return countryHtml(s);
}
let panelKey = "", panelWas = "";
function drawPanel() {
  const s = state.sel, k = s ? s.type + s.id : "", same = k === panelKey, old = col.querySelector(".panel");
  const sheet = !!s && PHONE.matches && !state.flat && (state.view === "map" || !isPlace(s)); app.classList.toggle("sheet", sheet);
  const html = panelHtml() + `<div class="foot">“Waiting for review” means: the author has not checked this text yet.</div>`;
  if (old && same && html === panelWas) return; // nothing new to show
  panelWas = html;
  if (old && same) { const y = old.scrollTop, on = old.contains(document.activeElement) ? document.activeElement : null, id = on && (on.id ? "#" + on.id : on.dataset.to ? `[data-to="${on.dataset.to}"]` : ""); old.classList.remove("enter"); old.innerHTML = html; old.scrollTop = y; if (id && old.querySelector(id)) old.querySelector(id).focus({ preventScroll: true }); return; }
  const el = document.createElement("div"); el.className = "panel enter"; el.innerHTML = html;
  col.replaceChildren(el); if (sheet) col.scrollTop = 0; countUp(el); panelKey = k;
}
function countUp(el) {
  if (calm()) return;
  el.querySelectorAll("[data-n]").forEach(b => { const n = +b.dataset.n; if (n < 2) return; const ip = d3.interpolateRound(0, n); d3.select(b).transition().duration(600).ease(d3.easeCubicOut).tween("n", () => t => { b.textContent = ip(t); }); });
}
function showPart(id, scroll) {
  const was = col.querySelectorAll(`[data-part="${id}"] :is(.it, li)`).length;
  state.open.add(id); drawPanel();
  const box = col.querySelector(`[data-part="${id}"]`); if (!box) return;
  if (scroll) { // only the panel moves; inside another page scrollIntoView would move that page too
    const y = box.querySelector(".sec").getBoundingClientRect().top, sheet = app.classList.contains("sheet"), p = WIDE.matches ? col.querySelector(".panel") : sheet ? col : null;
    if (p) p.scrollTo({ top: p.scrollTop + y - p.getBoundingClientRect().top - (sheet ? 88 : 10), behavior: smooth() }); else scrollTo({ top: scrollY + y - 10, behavior: smooth() });
  }
  else { const next = box.querySelectorAll(":is(.it, li)")[was], a = next && next.querySelector("a, button"); if (a && byKey) a.focus({ preventScroll: true }); }
}
col.addEventListener("click", ev => {
  const b = ev.target.closest("button"), art = ev.target.closest(".inf");
  if (b) {
    if (b.dataset.place) return select({ type: "country", id: b.dataset.place });
    if (b.dataset.to) return showPart(b.dataset.to, true);
    if (b.dataset.open) return showPart(b.dataset.open);
    if (b.id === "closeSel") return closeChoice();
    if ("allKinds" in b.dataset) { state.means = new Set(MEANS); refresh(); return focusHead(col.querySelector("h2")); }
    if ("reload" in b.dataset) return location.reload();
  }
  if (art && !ev.target.closest("a")) setHot(art.dataset.key);
});
col.addEventListener("pointerover", ev => { if (state.mode !== "explore") return; const a = ev.target.closest(".inf"); setHot(a ? a.dataset.key : null); });
col.addEventListener("pointerleave", () => setHot(null));
col.addEventListener("focusin", ev => { if (byKey && state.mode === "explore") { const a = ev.target.closest(".inf"); setHot(a ? a.dataset.key : null); } });

// =========================================================================
// 15 SEARCH: countries (also under their names in the six languages), people and companies, events, articles
// =========================================================================
const search = $("search"), hits = $("hits"); let hitList = [], hitAt = -1;
const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ı/g, "i").replace(/ł/g, "l").replace(/đ/g, "d").replace(/ø/g, "o");
const wordsOf = s => plain(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
let index = null;
function buildIndex() {
  let names = []; try { names = ["en", "uk", "de", "fr", "es", "sk"].map(l => new Intl.DisplayNames([l], { type: "region" })); } catch (err) { /* only the English names */ }
  const other = iso => names.map(n => { try { return n.of(iso); } catch (err) { return ""; } }).join(" ");
  const place = (p, name, iso) => ({ name, place: p, words: wordsOf(`${name} ${ALSO[p] || ""} ${iso ? iso + " " + other(iso) : ""}`), n: placeArts(p).length });
  index = {
    places: [...actors.map(a => place(a.country, a.name, a.country)), ...siteCountries.filter(c => !codeOfSite.has(c.key) || !actorOf.has(codeOfSite.get(c.key))).map(c => place(codeOfSite.get(c.key) || "s:" + c.key, c.name, c.iso))].sort((a, b) => b.n - a.n),
    people: people.map(x => ({ ...x, place: x.code, words: wordsOf(x.name) })),
    events: [...evOrder].reverse().map(e => ({ event: e, words: wordsOf(e.text) })),
    articles: [...AR.values()].sort((a, b) => (a.date < b.date ? 1 : -1)).map(a => ({ article: a, words: wordsOf(a.title) }))
  };
}
function openHits(open) { hits.hidden = !open; search.setAttribute("aria-expanded", open); if (!open) { hitAt = -1; search.removeAttribute("aria-activedescendant"); } }
function drawHits() {
  const q = wordsOf(search.value); if (!q.length || search.value === chosenName()) return openHits(false);
  if (!index) buildIndex();
  // every word of the question must be the beginning of a word in the name or in the text
  const find = (list, n) => list.filter(x => q.every(w => x.words.some(v => v.startsWith(w)))).slice(0, n);
  const groups = [["Countries", find(index.places, 5)], ["People, companies, pipelines", find(index.people, 4)], ["What happened", find(index.events, 4)], ["Articles", find(index.articles, 4)]].filter(g => g[1].length);
  hitList = groups.flatMap(g => g[1]); let i = 0;
  hits.innerHTML = groups.map(([t, list]) => `<div class="g" role="presentation">${t}</div>` + list.map(x => {
    const body = x.event ? `<span><span class="when">${esc(when(x.event))}</span>${esc(short(x.event.text, 90))}</span>` : x.article ? `<span><span class="when">${esc(nice(x.article.date.slice(0, 10)))}</span>${esc(short(x.article.title.trim(), 90))}</span>`
      : `${C[x.place] ? flag(x.place) : `<span class="sw"><i style="background:var(--s${stepOf(x.n)})"></i></span>`}${esc(x.name)}<span class="n">${x.code ? esc(cname(x.code)) : noArts ? "" : plural(x.n, "article")}</span>`;
    return `<div class="h" role="option" id="hit${i}" data-i="${i}" aria-selected="${i++ === hitAt}">${body}</div>`;
  }).join("")).join("") || `<div class="none">Nothing found for “${esc(short(search.value, 30))}”. Try a country, for example Hungary.</div>`;
  openHits(true); if (hitAt < 0) say(hitList.length ? plural(hitList.length, "result") + "." : "Nothing found.");
}
function takeHit(i) {
  const x = hitList[i]; if (!x) return; openHits(false);
  if (x.article) return window.open(artUrl(x.article).url, "_blank", "noopener");
  search.value = "";
  if (x.event) select({ type: "event", id: x.event.id }); else select(x.place.startsWith("s:") ? { type: "sitecountry", id: x.place.slice(2) } : { type: "country", id: x.place });
  if (!byKey) search.blur();
}
const chosenName = () => (state.about ? placeName(state.about) : "");
const showChosen = () => { if (document.activeElement !== search) search.value = chosenName(); $("searchX").hidden = !search.value; };
search.addEventListener("input", () => { hitAt = -1; $("searchX").hidden = !search.value; drawHits(); });
search.addEventListener("focus", () => { openFilter(false); openExtra(false); search.select(); drawHits(); });
search.addEventListener("blur", () => setTimeout(() => { openHits(false); showChosen(); }, 160));
search.addEventListener("keydown", ev => {
  if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
    ev.preventDefault(); if (hits.hidden) return drawHits(); if (!hitList.length) return;
    hitAt = hitAt < 0 && ev.key === "ArrowUp" ? hitList.length - 1 : (hitAt + (ev.key === "ArrowDown" ? 1 : -1) + hitList.length) % hitList.length;
    hits.querySelectorAll(".h").forEach((h, i) => h.setAttribute("aria-selected", i === hitAt)); $("hit" + hitAt).scrollIntoView({ block: "nearest" }); search.setAttribute("aria-activedescendant", "hit" + hitAt);
  } else if (ev.key === "Enter") { if (hits.hidden) return drawHits(); takeHit(Math.max(0, hitAt)); }
  else if (ev.key === "Escape" && !hits.hidden) { ev.stopPropagation(); openHits(false); search.value = chosenName(); search.select(); }
});
hits.addEventListener("pointerdown", ev => { ev.preventDefault(); }); // the field keeps the focus, so the list stays open
hits.addEventListener("click", ev => { const h = ev.target.closest("[data-i]"); if (h) takeHit(+h.dataset.i); });
$("searchX").addEventListener("click", () => { stop(); clearChoice(); search.value = ""; refresh({ push: true }); aim(600); search.focus({ preventScroll: true }); });

// =========================================================================
// 16 TOOLS
// =========================================================================
const usedMeans = MEANS.filter(m => links.concat(inner).some(l => l.means === m)), filter = $("filter"), filterBtn = $("filterBtn"), extra = $("extra"), moreBtn = $("moreBtn");
function drawFilter() {
  filter.innerHTML = `<p>Kinds of influence to show, ${monthName(state.i)}</p>` + usedMeans.map(m => `<button type="button" class="f" data-mean="${m}" aria-pressed="${state.means.has(m)}"><span class="box"><svg viewBox="0 0 12 10" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m1 5 3.5 3.5L11 1"/></svg></span>${glyph(m, false, 34)}${MEAN_TEXT[m][0]}<span class="n">${(state.view === "list" ? links.concat(inner) : links).filter(l => l.means === m && live(l) && touches(l)).length}</span></button>`).join("");
}
function openFilter(open) { if (open) stop(); filter.hidden = !open; filterBtn.setAttribute("aria-expanded", open); if (open) { openExtra(false); drawFilter(); } }
function closeBoxes() { openFilter(false); openExtra(false); openHelp(false); openPicker(false); openHits(false); $("linkBox").hidden = true; }
function openExtra(open) { extra.classList.toggle("open", open); moreBtn.setAttribute("aria-expanded", open); if (open) openFilter(false); }
filterBtn.addEventListener("click", () => openFilter(filter.hidden));
moreBtn.addEventListener("click", () => openExtra(!extra.classList.contains("open")));
filter.addEventListener("click", ev => {
  const b = ev.target.closest("[data-mean]"); if (!b) return; const m = b.dataset.mean;
  if (!state.sel && !state.about && state.view === "map") state.allArrows = true; // a filter shows its effect at once
  toggleKind(m); drawFilter(); filter.querySelector(`[data-mean="${m}"]`).focus();
});
$("allArrows").addEventListener("click", () => { const on = !(state.allArrows && !state.sel && !state.about); state.allArrows = on; if (on) { stop(); clearChoice(); } refresh({ push: true }); if (on) aim(500); });
$("langSel").innerHTML = Object.entries(LANGS).map(([c, n]) => `<option value="${c}" lang="${c === "ua" ? "uk" : c}">${n}</option>`).join("");
$("langSel").addEventListener("change", ev => {
  state.lang = ev.target.value; refresh();
  const t = `The article links now open in ${{ en: "English", ua: "Ukrainian", de: "German", fr: "French", es: "Spanish", sk: "Slovak" }[state.lang]}, where the site has a translation.`; // the titles stay English, so the page says what changed
  hint(t, 3200); say(t);
});
$("copyLink").addEventListener("click", copyLink); $("copyLink").hidden = !!BUNDLE && !BUNDLE.online; // a copy without an online address would give a path on the reader's own disk
$("backBtn").addEventListener("click", () => { if (state.left) goTour(state.left.id, state.left.step); else goStart(); if (byKey) { const b = col.querySelector("button"); if (b) b.focus({ preventScroll: true }); } });
bar.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.view) { state.view = b.dataset.view; state.flat = true; openFilter(false); refresh({ push: true }); if (state.view === "map") { measure(); aim(0); } }
  else if (b.dataset.frame) { state.mapWorld = b.dataset.frame === "world"; refresh(); aim(700); }
  else if (b.dataset.years) { state.allYears = b.dataset.years === "all"; refresh(); }
});
document.addEventListener("click", ev => {
  const g = ev.target.closest("[data-go]"); if (g) (g.dataset.go === "start" ? goStart : () => goExplore())();
  if (!ev.target.isConnected) return; // the click itself drew its button again
  const out = (box, btn) => !box.contains(ev.target) && !btn.contains(ev.target);
  if (!filter.hidden && out(filter, filterBtn)) openFilter(false);
  if (extra.classList.contains("open") && out(extra, moreBtn)) openExtra(false);
  if (!$("help").hidden && out($("help"), $("askBtn"))) openHelp(false);
  if (!$("linkBox").hidden && out($("linkBox"), $("copyLink"))) $("linkBox").hidden = true;
  if ($("picker") && !$("picker").hidden && out($("picker"), $("dateBtn"))) openPicker(false);
});
document.addEventListener("keydown", ev => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey) return; const field = /INPUT|SELECT|TEXTAREA/.test(ev.target.tagName);
  if (ev.key === "Escape") {
    if (!$("linkBox").hidden) { $("linkBox").hidden = true; return; }
    if (!$("help").hidden) { openHelp(false); return $("askBtn").focus(); }
    if (!filter.hidden) { openFilter(false); return filterBtn.focus(); }
    if (extra.classList.contains("open")) { openExtra(false); return moreBtn.focus(); }
    if ($("picker") && !$("picker").hidden) { openPicker(false); return $("dateBtn").focus(); }
    if (state.mode === "tour") goStart(); else if (state.mode === "explore" && (state.sel || state.about)) { if (ev.target === search) search.blur(); closeChoice(); }
  } else if (state.mode === "tour" && !field && (ev.key === "ArrowRight" || ev.key === "ArrowLeft") && !ev.target.closest(".node")) {
    ev.preventDefault(); if (ev.key === "ArrowLeft") goStep(state.step - 1); else if (state.step < curStory().steps.length - 1) goStep(state.step + 1);
  }
});
{ // A swipe turns the page of the story.
  let p = null;
  app.addEventListener("touchstart", ev => { p = state.mode === "tour" && ev.touches.length === 1 ? [ev.touches[0].clientX, ev.touches[0].clientY] : null; }, { passive: true });
  app.addEventListener("touchend", ev => {
    if (!p) return; const t = ev.changedTouches[0], dx = t.clientX - p[0], dy = t.clientY - p[1]; p = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < 1.6 * Math.abs(dy)) return;
    if (dx > 0) goStep(state.step - 1); else if (state.step < curStory().steps.length - 1) goStep(state.step + 1);
  }, { passive: true });
}

// =========================================================================
// 17 TIMELINE AND LIST
// =========================================================================
const TL = { key: "", box: null };
function drawTimeline() {
  if (!alt.querySelector(".tl")) { alt.innerHTML = `<div class="units tl-units">${UNITS}</div><div class="tl-head" aria-hidden="true"></div><svg class="tl" role="group"></svg>`; TL.key = ""; }
  const el = alt.querySelector(".tl"), w = Math.max(280, el.clientWidth), avail = WIDE.matches ? alt.clientHeight - 30 - alt.querySelector(".tl-units").offsetHeight : 0, k = [w, avail, state.allYears, state.about].join();
  if (k !== TL.key) { TL.key = k; buildTimeline(el, w, avail); }
  const s = d3.select(el);
  s.attr("aria-label", `Timeline, ${monthName(state.i)}. One row for each country, one square for each event. Use the arrow keys to move between the events.`);
  s.selectAll("g.ev").attr("class", d => `ev${d.e.yearOnly ? " yo" : ""}${reached(d.e) ? "" : " next"}${touches(d.e) ? "" : " dim"}${state.caption === d.e.id || (state.sel && state.sel.id === d.e.id) ? " on" : ""}`);
  s.select(".now").attr("x", TL.x(state.i)).attr("width", Math.max(4, TL.x(state.i + 1) - TL.x(state.i)));
  s.selectAll(".lane text.n").text(c => (c === "other" ? "" : plural(eventsOf(c).length, "event")));
}
function buildTimeline(el, w, avail) {
  const s = d3.select(el), ml = w < 560 ? 42 : 176, mr = 2, sz = 11, gap = 2, all = state.allYears, slim = ml < 100, line = slim ? 20 : 0; // slim: the name stands above the squares, not beside them
  const n = d3.rollup(evOrder.flatMap(e => [...e.codes].filter(c => C[c])), v => v.length, c => c), top = [...n].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 9).map(d => d[0]);
  if (C[state.about] && !top.includes(state.about)) top.pop() && top.unshift(state.about);
  const lanes = [...top, "other"], firstY = d3.min(evOrder, e => e.year);
  // x: month number -> place. "All years" uses the same months, only counted from the first event.
  const x = all ? d3.scaleLinear([(firstY - 1 - Y0) * 12, NM], [ml, w - mr]) : d3.scaleLinear([0, NM], [ml, w - mr]);
  const pos = e => (e.year - Y0) * 12 + e.t0.getMonth();
  const marks = []; let y = 0;
  const rows = lanes.map(c => {
    const mine = evOrder.filter(e => (all || e.year >= Y0) && (c === "other" ? ![...e.codes].some(q => top.includes(q)) : e.codes.has(c))), lv = [];
    const ds = mine.map(e => {
      const m = (x(pos(e)) + x(pos(e) + 1)) / 2, x0 = e.yearOnly ? x((e.year - Y0) * 12) : m - sz / 2, x1 = Math.min(w - 1, m + sz / 2);
      let k = 0; while (k < lv.length && lv[k] > x0 - gap) k++; lv[k] = x1; return { e, c, id: c + e.id, m: Math.min(m, w - mr - sz / 2 - 1), x0, k };
    });
    marks.push(...ds); return { c, ds, h: line + Math.max(44, lv.length * (sz + 3) + 16), n: lv.length };
  });
  const spare = Math.max(0, avail - d3.sum(rows, r => r.h)) / rows.length;
  rows.forEach(r => { r.h += spare; r.y = y; y += r.h; r.ds.forEach(d => { d.y = r.y + line + (r.h - line) / 2 + (d.k - (r.n - 1) / 2) * (sz + 3); }); });
  s.selectAll("*").remove(); s.attr("viewBox", `0 0 ${w} ${y}`).style("height", y + "px");
  s.append("defs").html(`<clipPath id="round2" clipPathUnits="objectBoundingBox"><circle cx=".5" cy=".5" r=".5"/></clipPath>`); // its own: the one of the map is hidden with the map
  s.append("rect").attr("class", "now").attr("height", y);
  const years = all ? d3.range(Math.ceil(firstY / 10) * 10, YN + 1, 10) : d3.range(Y0, YN + 1), px = v => x((v - Y0) * 12);
  s.selectAll("line.grid").data(years).join("line").attr("class", "grid").attr("x1", px).attr("x2", px).attr("y2", y);
  alt.querySelector(".tl-head").innerHTML = years.filter((v, i) => w > 560 || all || i % 2 === 0).map(v => `<span style="left:${px(v)}px">${v}</span>`).join("");
  const lane = s.selectAll("g.lane").data(rows).join("g").attr("class", r => "lane" + (r.c === "other" ? " fixed" : "") + (r.c === state.about ? " pick" : "")).datum(r => r.c).on("click", (ev, c) => { if (c !== "other") select({ type: "country", id: c }); });
  lane.each(function (c, i) {
    const r = rows[i], g = d3.select(this), cy = r.y + line + (r.h - line) / 2, name = c === "other" ? "Other countries" : c === "BA" && !slim ? "Bosnia and Herz." : cname(c);
    s.append("line").attr("class", "row").attr("x2", w).attr("y1", r.y + r.h - .5).attr("y2", r.y + r.h - .5);
    g.append("rect").attr("class", "bg").attr("x", 1).attr("y", r.y + 2).attr("width", slim ? w - 2 : ml - 12).attr("height", r.h - 5);
    if (c !== "other") {
      g.attr("role", "button").attr("tabindex", 0).attr("aria-label", `Choose ${cname(c)}`).on("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select({ type: "country", id: c }); } });
      g.append("circle").attr("cx", 14).attr("cy", cy).attr("r", 12.5).attr("fill", "var(--ink)"); g.append("image").attr("href", flagUrl(c)).attr("x", 3).attr("y", cy - 11).attr("width", 22).attr("height", 22).attr("clip-path", "url(#round2)");
    }
    const beside = !slim && c !== "other";
    g.append("text").attr("x", beside ? 38 : 0).attr("y", slim ? r.y + 14 : beside ? cy - 7 : cy).text(name);
    g.append("text").attr("class", "n").attr("x", slim ? textW(name) * 1.09 + 8 : 38).attr("y", slim ? r.y + 14 : cy + 9);
  });
  const ev = s.append("g").selectAll("g.ev").data(marks, d => d.id).join("g").attr("class", "ev").attr("role", "button").attr("tabindex", -1).attr("aria-label", d => `${d.c === "other" ? "" : cname(d.c) + ". "}${when(d.e)}. ${d.e.text}`)
    .on("pointermove", (ev, d) => showTip(ev, `<b>${esc(when(d.e))}</b><br>${esc(short(d.e.text))}`)).on("pointerleave", hideTip).on("click", (ev, d) => select({ type: "event", id: d.e.id }))
    .on("keydown", (ev, d) => {
      if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); return select({ type: "event", id: d.e.id }); }
      const row = marks.filter(q => q.c === d.c), go = { ArrowRight: () => row[row.indexOf(d) + 1], ArrowLeft: () => row[row.indexOf(d) - 1], ArrowDown: () => near(1), ArrowUp: () => near(-1) }[ev.key]; if (!go) return;
      const near = step => { for (let i = lanes.indexOf(d.c) + step; lanes[i]; i += step) { const r = marks.filter(q => q.c === lanes[i]); if (r.length) return d3.least(r, q => Math.abs(q.m - d.m)); } };
      ev.preventDefault(); const to = go(); if (!to) return;
      s.selectAll("g.ev").attr("tabindex", q => (q === to ? 0 : -1)).filter(q => q === to).node().focus();
    });
  ev.filter((d, i) => i === 0).attr("tabindex", 0);
  ev.filter(d => d.e.yearOnly).append("line").attr("x1", d => d.x0 + 2).attr("x2", d => d.m - sz / 2).attr("y1", d => d.y).attr("y2", d => d.y); // a thin line: some day in this year
  ev.append("rect").attr("class", "m").attr("x", d => d.m - sz / 2).attr("y", d => d.y - sz / 2).attr("width", sz).attr("height", sz);
  ev.append("rect").attr("class", "hit").attr("x", d => d.m - 9).attr("y", d => d.y - 8).attr("width", 18).attr("height", 16);
  TL.x = x; TL.box = () => { const r = el.getBoundingClientRect(); return [r.left + ml * r.width / w, r.right - mr * r.width / w]; };
}
function drawList() {
  const y = alt.scrollTop, p = state.about, about = p ? `: ${esc(placeName(p))}` : "", ev = p ? eventsOf(p) : evOrder.filter(e => reached(e) && !e.planned).reverse(), plan = plannedOf(p);
  const ls = links.concat(inner).filter(l => live(l) && touches(l)), shown = ls.filter(l => state.means.has(l.means)), off = ls.length - shown.length;
  const evRow = e => `<div class="r"><div>${esc(when(e))}<div class="meta">${badge(e)}</div></div><div>${esc(e.text)}</div><div class="read">${srcLinks(e)}</div></div>`;
  const inRow = l => `<div class="r i"><div>${l.a === l.b ? `Inside ${the(l.a)}${esc(cname(l.a))}` : `${esc(cname(l.a))} → ${esc(cname(l.b))}`}<div class="meta">${kindTag(l.means)}${badge(l)}</div></div><div>${esc(l.text)}</div><div class="read">${srcLinks(l)}</div></div>`;
  const block = (id, title, rows, first) => { const all = state.open.has(id) || rows.length <= 14; return `<h2 class="sec${first ? " first" : ""}">${title}${about} (${rows.length})</h2>${(all ? rows : rows.slice(0, 12)).join("") || note(p ? `No rows for ${esc(placeName(p))} at this date.` : "Nothing at this date.")}${all ? "" : `<button type="button" class="more" data-open="${id}">Show all ${rows.length}</button>`}`; };
  const html = `<div class="tbl">${block("l-ev", "What happened", ev.map(evRow), true)}${plan.length ? block("l-plan", "Planned", plan.map(evRow)) : ""}${block("l-inf", "Who has influence on whom", shown.map(inRow))}${off ? note(`Your filter hides ${plural(off, "row")}. <button type="button" class="lk" data-all-kinds>Show them again</button>`) : ""}</div>`;
  if (alt.dataset.was !== "list" || TL.list !== html) { alt.innerHTML = html; TL.list = html; alt.scrollTop = y; }
}
alt.addEventListener("click", ev => {
  const b = ev.target.closest("button"); if (!b) return;
  if (b.dataset.open) { const n = 12, id = b.dataset.open; state.open.add(id); drawList(); if (byKey) { const a = alt.querySelectorAll(id === "l-inf" ? ".r.i a" : ".r:not(.i) a")[n]; if (a) a.focus({ preventScroll: true }); } }
  else if ("allKinds" in b.dataset) { state.means = new Set(MEANS); refresh(); focusHead([...alt.querySelectorAll("h2")].pop()); }
});

// =========================================================================
// 18 PUTTING IT TOGETHER
// =========================================================================
// After a change of mode other buttons stand under the pointer: the second click of a double click must not press them.
let turned = -1e9, lastAt = [0, 0];
addEventListener("click", ev => {
  if (ev.detail && performance.now() - turned < 450 && Math.hypot(ev.clientX - lastAt[0], ev.clientY - lastAt[1]) < 14) { ev.stopPropagation(); ev.preventDefault(); return; }
  lastAt = [ev.clientX, ev.clientY];
}, true);
// The strip under the map changes its height smoothly when it changes its job: stories, steps or time.
function setMode(m) {
  if (state.mode === m && strip.firstChild && m !== "tour") return;
  if (ready && m !== state.mode) turned = performance.now();
  const h0 = strip.offsetHeight, first = !strip.firstChild; state.mode = m; app.dataset.mode = m; panelKey = ""; panelWas = ""; hist = null; app.classList.remove("sheet"); openFilter(false); openExtra(false); openHelp(false);
  if (m !== "explore") { state.view = "map"; app.dataset.view = "map"; }
  // For the keyboard: the text and the stories come before the map; when exploring, the details come after it.
  if (m === "explore") app.append(col); else app.insertBefore(col, strip);
  touchRule();
  if (m === "start") drawStart(); else if (m === "tour") drawTour(); else { col.replaceChildren(); drawTime(); }
  measure(); const h1 = strip.offsetHeight;
  if (!first && !calm() && WIDE.matches && h0 !== h1) { strip.style.overflow = "hidden"; strip.animate([{ height: h0 + "px" }, { height: h1 + "px" }], { duration: 420, easing: "cubic-bezier(.4,0,.2,1)" }).finished.then(() => { strip.style.overflow = ""; }, () => {}); }
  if (!first && !WIDE.matches) scrollTo(0, 0);
}
function refresh({ push = false } = {}) {
  app.dataset.view = state.view; hideTip();
  if (state.mode === "explore") {
    app.classList.toggle("nosel", !state.sel);
    const had = app.classList.contains("sheet"); drawPanel(); if (had !== app.classList.contains("sheet")) measure();
    const press = (sel, on) => bar.querySelectorAll(sel).forEach(b => b.setAttribute("aria-pressed", on(b)));
    press("[data-view]", b => b.dataset.view === state.view); press("[data-frame]", b => (b.dataset.frame === "world") === state.mapWorld); press("[data-years]", b => (b.dataset.years === "all") === state.allYears);
    $("duoMap").hidden = $("allArrows").hidden = state.view !== "map"; $("duoTl").hidden = filterBtn.hidden = false; $("duoTl").hidden = state.view !== "timeline"; filterBtn.hidden = state.view === "timeline";
    const every = state.allArrows && !state.sel && !state.about; $("allArrows").classList.toggle("on", every);
    $("allArrows").firstElementChild.textContent = every ? "Hide all arrows" : "Show all arrows"; $("allArrows").lastElementChild.textContent = every ? "Hide arrows" : "All arrows";
    const off = usedMeans.filter(m => !state.means.has(m)).length; filterBtn.textContent = off ? `Filter (${usedMeans.length - off} of ${usedMeans.length})` : "Filter";
    $("backBtn").lastElementChild.textContent = state.left ? "Back to the story" : "Stories"; $("langSel").value = state.lang; showChosen();
    if (state.view === "timeline") drawTimeline(); else if (state.view === "list") drawList();
    alt.dataset.was = state.view;
    if (hist && hist.line !== (state.view === "timeline" && !state.allYears)) sizeTime();
    updateTime();
  } else if (state.mode === "tour") drawStep(1);
  updateMap(); saveHash(push);
}
let rs = null;
new ResizeObserver(() => { clearTimeout(rs); rs = setTimeout(resized, 120); }).observe(app);
function resized() {
  const w = W, h = H, mid = T.invert([V.cx, V.cy]), k = T.k; touchRule();
  if (state.view === "map") {
    const m = mapBox.getBoundingClientRect(); if (Math.abs(m.width - w) < 1 && Math.abs(m.height - h) < 1) return;
    measure();
  }
  if (state.mode === "explore") { TL.key = ""; if (state.view === "timeline") drawTimeline(); sizeTime(); updateTime(); }
  moreBelow(); updateMap();
  if (camAuto) aim(0); else setT(d3.zoomIdentity.translate(V.cx - k * mid[0], V.cy - k * mid[1]).scale(k)); // the reader's own view stays in the middle
}
[WIDE, PHONE].forEach(q => q.addEventListener("change", () => { app.classList.remove("sheet"); panelKey = ""; if (state.mode === "explore") { refresh(); W = 0; resized(); } })); // W = 0: measure everything again
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { nameW.clear(); plateText = ""; kick(); });

// =========================================================================
// 19 ADDRESS AND LINKS: the page address remembers the view, so a link opens the same picture
// =========================================================================
function readHash(text = location.hash) {
  const p = new URLSearchParams(text.replace(/^#/, "")), d = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(p.get("date") || "");
  state.lang = langOf(p.get("lang")) || (ready ? state.lang : PAGE_LANG);
  const st = stories.find(s => s.id === p.get("story"));
  if (st) return goTour(st.id, Math.max(0, Math.min(st.steps.length - 1, (Math.floor(+p.get("step")) || 1) - 1)));
  if (!["date", "view", "sel", "about", "map", "arrows", "hide", "event"].some(k => p.has(k))) return goStart();
  state.i = d ? clampM((+d[1] - Y0) * 12 + +d[2] - 1) : NOW_I;
  Object.assign(state, { view: VIEWS.includes(p.get("view")) ? p.get("view") : "map", mapWorld: p.get("map") === "world", allArrows: p.get("arrows") === "all", allYears: p.get("years") === "all", story: null, left: null, preview: null, flat: false, open: new Set() });
  const hide = (p.get("hide") || "").split(","); state.means = new Set(MEANS.filter(m => !hide.includes(m)));
  // Old links used "BE" for the European Union.
  const raw = (p.get("sel") || "").replace(/^country:BE$/, "country:EU").replace(/^(arc:.*)\bBE\b/, "$1EU"), type = raw.split(":")[0], id = raw.slice(type.length + 1);
  const known = { country: () => !!C[id], actor: () => A.has(id), sitecountry: () => SC.has(id), event: () => evById.has(id), link: () => linkById.has(id), arc: () => { const [a, b, m] = id.split("|"); return !!C[a] && !!C[b] && MEANS.includes(m); } };
  state.sel = Object.hasOwn(known, type) && known[type]() ? sameChoice({ type, id }) : null;
  const about = p.get("about") || "", ev = p.get("event");
  state.about = isPlace(state.sel) ? placeOf(state.sel) : C[about] ? about : A.has(about) ? codeOf(about) : about.startsWith("s:") && SC.has(about.slice(2)) ? about : "";
  state.caption = state.sel && state.sel.type === "event" ? state.sel.id : evById.has(ev) ? ev : null;
  if (state.sel && state.sel.type === "event" && state.about && !evById.get(state.sel.id).codes.has(state.about)) state.about = "";
  const v = state.view; setMode("explore"); state.view = v; if (v === "map") { app.dataset.view = v; measure(); }
  refresh(); aim(opened ? 700 : 0);
  if (app.classList.contains("sheet")) scrollTo(0, scrollY + mapBox.getBoundingClientRect().top); // on a phone the map stays in sight above the text
}
function hashText(full) { // full: a link for other people also names the month of today
  const q = [];
  if (state.mode === "tour") q.push(`story=${state.story}`, `step=${state.step + 1}`);
  else if (state.mode === "explore") {
    if (full || state.i !== NOW_I) q.push("date=" + isoMonth(state.i));
    q.push("view=" + state.view);
    if (state.mapWorld) q.push("map=world"); if (state.allArrows) q.push("arrows=all"); if (state.allYears) q.push("years=all");
    if (state.sel) q.push(state.sel.type === "country" && state.sel.id === "BE" ? "sel=sitecountry:056" : `sel=${state.sel.type}:${encodeURIComponent(state.sel.id)}`);
    if (state.about && !isPlace(state.sel)) q.push("about=" + encodeURIComponent(state.about));
    if (state.caption && !(state.sel && state.sel.type === "event")) q.push("event=" + encodeURIComponent(state.caption));
    const hide = MEANS.filter(m => !state.means.has(m)); if (hide.length) q.push("hide=" + hide.join(","));
  }
  if (state.lang !== (!full ? PAGE_LANG : BUNDLE && HOME === BUNDLE.online ? "en" : START_LANG)) q.push("lang=" + state.lang);
  return q.join("&");
}
let hashT = null, pushNext = false, ready = false;
function writeHash() {
  const h = hashText(), push = pushNext && ready && !FRAMED; pushNext = false; // inside another page the Back button belongs to that page
  if (h !== location.hash.slice(1)) try { history[push ? "pushState" : "replaceState"](null, "", h ? "#" + h : location.pathname + location.search); } catch (err) { /* the address cannot be changed here */ }
  post("state", { hash: h });
}
function saveHash(push) { if (push) pushNext = true; clearTimeout(hashT); hashT = setTimeout(writeHash, 250); }
addEventListener("hashchange", () => { // Back and Forward
  stop(); clearTimeout(hashT); pushNext = false; closeBoxes(); readHash(); pushNext = false;
  search.value = chosenName(); $("searchX").hidden = !search.value; // also when the reader stands in the search field
});
// Where a copied link leads: to the page of the site that shows the map (?page=), to the online map, or to this page.
const HOME = (() => {
  try { const u = new URL(query.get("page")); if (/^https:\/\/(www\.)?resurgamhub\.org$/.test(u.origin) || u.origin === location.origin) return u.origin + u.pathname + u.search; } catch (err) { /* no page given */ }
  if (BUNDLE && BUNDLE.online) return BUNDLE.online;
  const u = new URL(location.href); u.hash = ""; ["embed", "theme", "page"].forEach(k => u.searchParams.delete(k)); // a friend opens the map on its own: with its header and in the friend's own mode
  return u.href;
})();
async function copyLink() {
  const b = $("copyLink"), link = HOME + "#" + hashText(true); let ok = true;
  try { await navigator.clipboard.writeText(link); }
  catch (err) { const t = document.createElement("textarea"); t.value = link; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); try { ok = document.execCommand("copy"); } catch (e) { ok = false; } t.remove(); b.focus(); }
  if (!ok) { openExtra(false); $("linkBox").hidden = false; $("linkText").value = link; $("linkText").focus(); $("linkText").select(); return; } // the browser does not allow it: the reader copies by hand
  b.textContent = "Link copied"; say("Link copied."); setTimeout(() => { b.textContent = "Copy link"; }, 1800);
}

// =========================================================================
// 20 INSIDE ANOTHER PAGE: see docs/embed.md
// =========================================================================
const MINE = /^#?$|^#?(.*&)?(date|view|sel|about|map|arrows|years|hide|event|story|lang)=/; // other marks in the address, such as "#content", belong to the site
addEventListener("message", ev => {
  const m = order(ev); if (!m) return;
  if (m.type === "lang" && langOf(m.lang)) { PAGE_LANG = state.lang = langOf(m.lang); if (state.mode !== "start") refresh(); else saveHash(); }
  else if (m.type === "state" && typeof m.hash === "string" && MINE.test(m.hash) && m.hash.replace(/^#/, "") !== hashText()) { stop(); closeBoxes(); readHash(m.hash); }
});

// ---- opening: the four shades arrive one after another, from few articles to many, on the map and in its key ----
// "ready" goes out before the first "state": a link that was clicked on the site while the map was loading is then still in the address.
readHash(); glide = null; aim(0); root.dataset.map = "ready"; post("ready"); writeHash(); ready = true;
{
  const level = x => stepOf(artsOf(x.c.arts).length), segs = [...key.querySelectorAll(".seg i:not(.none)")];
  if (calm()) { opened = true; updateMap(); }
  else {
    segs.forEach((s, i) => s.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 350, delay: 150 + i * 170, easing: "cubic-bezier(.4,0,.2,1)", fill: "backwards" }));
    [1, 2, 3, 4].forEach(s => setTimeout(() => { if (s === 4) opened = true; land.attr("data-s", x => (level(x) <= s ? level(x) : 0)); }, 150 + (s - 1) * 170));
  }
}
})().catch(err => { console.error(err); if (!document.documentElement.dataset.map) window.mapFailed(); }); // mapFailed stands in index.html
