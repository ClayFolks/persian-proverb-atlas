// Made by Farbod Yekta.
// Persian Proverb Atlas — Bilingual Persian Proverb & Literary Reference Studio.
import * as core from "./core.js";
import * as R from "./reference.js";

const VIEWS = ["reference", "browse", "collections", "flashcards", "export"];
const LS = { theme: "ppa_theme", collections: "ppa_collections_v1", cards: "ppa_flashcards_v1", notes: "ppa_notes_v1" };
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fa = (s, cls = "") => '<span class="fa ' + cls + '" lang="fa" dir="rtl">' + esc(s) + "</span>";

const state = {
  proverbs: [], themes: [], view: "reference",
  q: "", theme: "all", register: "all", source: "all", sort: "default",
  current: null, collection: "Bookmarks", cardRevealed: false, cardCurrent: null, cardDir: "fa-en",
  exportScope: "filtered", script: "nastaliq", pro: null,
};

function isPro() { return !!(state.pro && state.pro.isUnlocked()); }
function freeSet() { return new Set(state.proverbs.slice(0, R.FREE_COUNT).map((p) => p.id)); }
function locked(p) { return !isPro() && !freeSet().has(p.id); }
function requirePro(f) { if (isPro()) return true; if (state.pro && state.pro.requirePro) state.pro.requirePro(f); return false; }
function load(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
function today() { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); }
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.timer); toast.timer = setTimeout(() => t.classList.remove("show"), 2200); }
function download(name, text, type) {
  const blob = new Blob([text], { type: type || "text/plain;charset=utf-8" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
function themeName(id) { const t = state.themes.find((x) => x.id === id); return t ? t.name : id; }
function byId(id) { return state.proverbs.find((p) => p.id === id); }
function collections() { const c = load(LS.collections, null); return c && typeof c === "object" ? c : { Bookmarks: [] }; }

function filtered() {
  const list = R.filterReference(state.proverbs, { q: state.q, theme: state.theme, register: state.register, source: state.source });
  return R.sortProverbs(list, state.sort);
}

function filterBar(extra = "") {
  const themeOpts = ['<option value="all">All themes</option>'].concat(state.themes.map((t) => '<option value="' + esc(t.id) + '"' + (state.theme === t.id ? " selected" : "") + ">" + esc(t.name) + " · " + esc(t.fa) + "</option>")).join("");
  const sources = Array.from(new Set(state.proverbs.map(R.sourceGroup))).sort();
  const srcOpts = ['<option value="all">All sources</option>'].concat(sources.map((s) => '<option value="' + esc(s) + '"' + (state.source === s ? " selected" : "") + ">" + esc(s) + "</option>")).join("");
  return '<div class="toolbar filterbar">' +
    '<input id="q" type="search" placeholder="Search Persian, transliteration or English  (/)" value="' + esc(state.q) + '" aria-label="Search">' +
    '<select id="theme" aria-label="Theme">' + themeOpts + "</select>" +
    '<select id="register" aria-label="Register"><option value="all">All registers</option><option value="literary"' + (state.register === "literary" ? " selected" : "") + '>Literary (classical verse)</option><option value="colloquial"' + (state.register === "colloquial" ? " selected" : "") + ">Colloquial (folk sayings)</option></select>" +
    '<select id="source" aria-label="Source">' + srcOpts + "</select>" + extra + "</div>";
}

function listHtml(list) {
  const cols = collections();
  if (!list.length) return '<p class="empty">No entries match these filters.</p>';
  return list.map((p, i) => '<button type="button" class="entry-item' + (p.id === state.current ? " sel" : "") + '" data-open="' + esc(p.id) + '">' +
    '<span class="ei-n">' + (i + 1) + "</span>" +
    '<span class="ei-body">' + fa(p.fa, "ei-fa") + '<span class="ei-tr">' + esc(p.transliteration) + '</span><span class="ei-en">' + esc(p.englishEquivalent) + "</span></span>" +
    (locked(p) ? '<span class="tag pro">PRO</span>' : R.isBookmarked(cols, p.id) ? '<span class="bm" title="Bookmarked">★</span>' : "") + "</button>").join("");
}

function entryHtml(p) {
  if (!p) return '<p class="empty">Select an entry.</p>';
  const cols = collections();
  const cards = load(LS.cards, {});
  const notes = load(LS.notes, {});
  const idx = state.proverbs.indexOf(p);
  const head = '<div class="entry-head"><div class="toolbar"><span class="tag">' + (idx + 1) + " / " + state.proverbs.length + '</span><span class="tag ' + (R.registerOf(p) === "literary" ? "accent" : "") + '">' + R.registerLabel(R.registerOf(p)) + '</span><span class="tag">' + esc(R.sourceGroup(p)) + "</span>" +
    (p.themes || []).map((t) => '<span class="tag">' + esc(themeName(t)) + "</span>").join("") + '</div><div class="toolbar">' +
    '<button class="small" type="button" data-nav-entry="-1">‹ Prev</button><button class="small" type="button" data-nav-entry="1">Next ›</button></div></div>';
  if (locked(p)) {
    return head + '<div class="entry-fa locked-fa">' + fa(p.fa, "display") + '</div><p class="translit">' + esc(p.transliteration) + "</p>" +
      '<div class="lockbox" style="margin-top:12px"><strong>Full reference entry is part of Pro</strong><p>The free tier includes ' + R.FREE_COUNT + " complete entries. Pro opens literal translations, meanings, English equivalents, examples and cultural usage notes for all " + state.proverbs.length + ' entries, plus collections, flashcards and exports.</p><button class="primary" type="button" data-unlock="The full reference entry">Unlock Pro</button></div>';
  }
  const inCols = Object.keys(cols).filter((k) => cols[k].includes(p.id));
  return head +
    '<div class="entry-fa">' + fa(p.fa, "display") + "</div>" +
    '<p class="translit">' + esc(p.transliteration) + "</p>" +
    '<div class="gloss-grid">' +
    '<div class="gloss"><h3>Literal translation</h3><p>' + esc(p.literal) + "</p></div>" +
    '<div class="gloss"><h3>Meaning</h3><p>' + esc(p.meaning) + "</p></div>" +
    '<div class="gloss"><h3>Idiomatic English equivalent</h3><p class="equiv">“' + esc(p.englishEquivalent) + "”</p></div>" +
    "</div>" +
    (p.example ? '<section class="sub-block"><h3>Usage example</h3><p>' + fa(p.example.fa, "example-fa") + '</p><p class="muted">' + esc(p.example.en) + "</p></section>" : "") +
    '<section class="sub-block"><h3>Cultural &amp; usage note</h3><p>' + esc(p.note || "—") + '</p><p class="small muted" style="margin-top:4px">Source: ' + esc(p.source || "—") + "</p></section>" +
    '<section class="sub-block"><h3>Collections &amp; study</h3><div class="toolbar">' +
    '<select id="bm-collection" aria-label="Collection">' + Object.keys(cols).map((k) => '<option value="' + esc(k) + '"' + (state.collection === k ? " selected" : "") + ">" + esc(k) + "</option>").join("") + "</select>" +
    '<button class="small" type="button" data-bookmark="' + esc(p.id) + '">' + ((cols[state.collection] || []).includes(p.id) ? "★ Remove from " : "☆ Save to ") + esc(state.collection) + "</button>" +
    '<button class="small" type="button" data-new-collection="' + esc(p.id) + '">New collection…</button>' +
    '<button class="small" type="button" data-card="' + esc(p.id) + '">' + (cards[p.id] ? "In flashcards" : "+ Add to flashcards") + "</button>" +
    '<button class="small" type="button" data-copy="' + esc(p.id) + '">Copy citation</button></div>' +
    (inCols.length ? '<p class="small muted" style="margin-top:6px">Saved in: ' + inCols.map(esc).join(", ") + "</p>" : "") +
    '<label class="field" style="margin-top:8px">Personal note<textarea id="note" data-note="' + esc(p.id) + '" rows="2" placeholder="Add a note for this entry (saved in this browser)">' + esc(notes[p.id] || "") + "</textarea></label></section>" +
    relatedHtml(p);
}

function relatedHtml(p) {
  const rel = core.relatedProverbs(state.proverbs, p, 4) || [];
  if (!rel.length) return "";
  return '<section class="sub-block"><h3>Related entries</h3><div class="chips">' + rel.map((r) => '<button class="chip" type="button" data-open="' + esc(r.id) + '">' + fa(r.fa) + "</button>").join("") + "</div></section>";
}

function viewReference() {
  const list = filtered();
  let cur = byId(state.current);
  if (!cur || !list.includes(cur)) cur = list[0] || state.proverbs[0];
  state.current = cur ? cur.id : null;
  const day = core.proverbOfTheDay(state.proverbs, today());
  return '<div class="view"><section class="panel"><div class="body filter-body">' + filterBar('<select id="sort" aria-label="Sort"><option value="default">Atlas order</option><option value="alpha-fa"' + (state.sort === "alpha-fa" ? " selected" : "") + '>Persian alphabetical</option><option value="alpha-en"' + (state.sort === "alpha-en" ? " selected" : "") + '>Transliteration A–Z</option><option value="source"' + (state.sort === "source" ? " selected" : "") + '>By source</option></select><span class="sub muted">' + list.length + " of " + state.proverbs.length + '</span><button class="small" type="button" data-open="' + esc(day.id) + '" title="Entry of the day">Entry of the day</button>') + "</div></section>" +
    '<div class="cols ref-cols"><section class="panel"><header><h2>Entries</h2><span class="spacer"></span><span class="sub">' + list.length + '</span></header><div class="entry-list" id="entry-list">' + listHtml(list) + "</div></section>" +
    '<section class="panel entry-panel"><header><h2>Reference entry</h2><span class="spacer"></span><button class="small" type="button" data-script-toggle>' + (state.script === "nastaliq" ? "Nastaliq" : "Naskh") + ' script</button></header><div class="body entry-body">' + entryHtml(cur) + "</div></section></div></div>";
}

function viewBrowse() {
  const list = filtered();
  return '<div class="view"><section class="panel"><header><h2>Reference index</h2><span class="spacer"></span><span class="sub">' + list.length + ' entries</span></header><div class="body filter-body">' + filterBar("") + "</div>" +
    '<div class="table-wrap" style="max-height:none"><table class="grid index-table"><thead><tr><th>#</th><th class="rtl">فارسی</th><th>Transliteration</th><th>Literal translation</th><th>English equivalent</th><th>Register</th><th>Source</th><th>Themes</th></tr></thead><tbody>' +
    list.map((p, i) => { const l = locked(p); return '<tr class="clickable" data-open="' + esc(p.id) + '"><td class="muted">' + (i + 1) + '</td><td class="rtl">' + fa(p.fa, "cell-fa") + "</td><td><em>" + esc(p.transliteration) + "</em></td><td>" + (l ? '<span class="tag pro">PRO</span>' : esc(p.literal)) + "</td><td>" + (l ? "" : esc(p.englishEquivalent)) + "</td><td>" + R.registerLabel(R.registerOf(p)) + "</td><td>" + esc(R.sourceGroup(p)) + '</td><td class="small">' + (p.themes || []).map(themeName).map(esc).join(", ") + "</td></tr>"; }).join("") +
    "</tbody></table></div></section></div>";
}

function viewCollections() {
  const cols = collections();
  if (!cols[state.collection]) state.collection = Object.keys(cols)[0] || "Bookmarks";
  const ids = cols[state.collection] || [];
  const items = ids.map(byId).filter(Boolean);
  return '<div class="view"><div class="cols c-side"><section class="panel"><header><h2>Collections</h2><span class="spacer"></span><button class="small" type="button" data-new-collection="">New…</button></header><div class="coll-list">' +
    Object.keys(cols).map((k) => '<button type="button" class="root-item' + (k === state.collection ? " sel" : "") + '" data-coll="' + esc(k) + '"><span class="rf">' + esc(k) + '</span><span class="rm">' + cols[k].length + " entries</span></button>").join("") +
    '</div><div class="body small muted">Collections and bookmarks are stored in this browser only.</div></section>' +
    '<section class="panel"><header><h2>' + esc(state.collection) + '</h2><span class="spacer"></span><span class="sub">' + items.length + ' entries</span>' +
    (state.collection !== "Bookmarks" ? '<button class="small danger" type="button" data-del-coll="' + esc(state.collection) + '">Delete collection</button>' : "") +
    '<button class="small" type="button" data-export-coll="md">Markdown</button><button class="small" type="button" data-export-coll="csv">CSV</button></header>' +
    (items.length ? '<div class="table-wrap" style="max-height:none"><table class="grid"><thead><tr><th class="rtl">فارسی</th><th>Transliteration</th><th>Meaning</th><th>English equivalent</th><th></th></tr></thead><tbody>' +
      items.map((p) => '<tr><td class="rtl"><button class="link" type="button" data-open="' + esc(p.id) + '">' + fa(p.fa, "cell-fa") + "</button></td><td><em>" + esc(p.transliteration) + "</em></td><td>" + (locked(p) ? '<span class="tag pro">PRO</span>' : esc(p.meaning)) + "</td><td>" + (locked(p) ? "" : esc(p.englishEquivalent)) + '</td><td class="right"><button class="small" type="button" data-uncoll="' + esc(p.id) + '">Remove</button></td></tr>').join("") +
      "</tbody></table></div>" : '<div class="empty">No entries in this collection yet. Open an entry in the Reference view and choose “Save to ' + esc(state.collection) + "”.</div>") + "</section></div></div>";
}

function viewFlashcards() {
  const cards = load(LS.cards, {});
  const ids = Object.keys(cards).filter(byId);
  const due = R.dueFlashcards(Object.fromEntries(ids.map((i) => [i, cards[i]])), today());
  if (!state.cardCurrent || !cards[state.cardCurrent] || (!due.some((c) => c.id === state.cardCurrent) && due.length)) state.cardCurrent = due.length ? due[0].id : null;
  const p = state.cardCurrent ? byId(state.cardCurrent) : null;
  let card;
  if (!ids.length) card = '<div class="empty">No flashcards yet. Add entries from the Reference view, or load a starter deck.</div>';
  else if (!p) card = '<div class="empty">No cards due today. Next review: ' + esc(ids.map((i) => cards[i].due).sort()[0]) + ".</div>";
  else {
    const c = cards[p.id];
    const front = state.cardDir === "fa-en" ? '<div class="fc-front">' + fa(p.fa, "display") + '</div><p class="translit">' + esc(p.transliteration) + "</p>" : '<div class="fc-front en">' + esc(p.englishEquivalent) + "</div>";
    const back = state.cardDir === "fa-en" ? '<div class="fc-back"><p><strong>Meaning:</strong> ' + esc(p.meaning) + '</p><p><strong>English equivalent:</strong> “' + esc(p.englishEquivalent) + '”</p><p class="muted"><strong>Literal:</strong> ' + esc(p.literal) + "</p></div>"
      : '<div class="fc-back">' + fa(p.fa, "display") + '<p class="translit">' + esc(p.transliteration) + "</p><p>" + esc(p.meaning) + "</p></div>";
    card = '<div class="flash"><div class="small muted">Box ' + c.box + " of 5 · reviewed " + c.seen + " times</div>" + front +
      (state.cardRevealed ? back + '<div class="toolbar grades"><button type="button" data-fc="0" class="g-again">Did not know</button><button type="button" data-fc="1" class="primary">Knew it</button></div>' : '<button class="primary" type="button" data-fc-reveal>Reveal <kbd>Space</kbd></button>') + "</div>";
  }
  const boxes = [1, 2, 3, 4, 5].map((b) => ids.filter((i) => cards[i].box === b).length);
  return '<div class="view"><div class="kpis"><div class="kpi"><div class="k">Flashcards</div><div class="v">' + ids.length + '</div><div class="n">saved in this browser</div></div>' +
    '<div class="kpi"><div class="k">Due today</div><div class="v accent">' + due.length + '</div><div class="n">' + esc(today()) + "</div></div>" +
    '<div class="kpi"><div class="k">Mature (box 4–5)</div><div class="v ok">' + (boxes[3] + boxes[4]) + '</div><div class="n">reviewed successfully several times</div></div>' +
    '<div class="kpi"><div class="k">Direction</div><div class="v" style="font-size:15px">' + (state.cardDir === "fa-en" ? "Persian → English" : "English → Persian") + '</div><div class="n"><button class="link" type="button" data-fc-dir>Switch direction</button></div></div></div>' +
    '<div class="cols c-side-r"><section class="panel"><header><h2>Study session</h2><span class="spacer"></span><span class="sub">Leitner boxes</span></header><div class="body">' + card + "</div></section>" +
    '<section class="panel"><header><h2>Decks</h2></header><div class="body stack"><div class="toolbar"><button class="small" type="button" data-fc-load="free">Load free entries</button><button class="small" type="button" data-fc-load="literary">Load literary verse' + (isPro() ? "" : ' <span class="tag pro">PRO</span>') + '</button><button class="small" type="button" data-fc-load="all">Load full atlas' + (isPro() ? "" : ' <span class="tag pro">PRO</span>') + '</button><button class="small" type="button" data-fc-load="collection">Load “' + esc(state.collection) + "”" + (isPro() ? "" : ' <span class="tag pro">PRO</span>') + "</button></div>" +
    '<table class="grid"><thead><tr><th>Box</th><th class="num">Cards</th><th>Review interval</th></tr></thead><tbody>' + boxes.map((n, i) => "<tr><td>Box " + (i + 1) + '</td><td class="num">' + n + "</td><td>" + R.LEITNER_DAYS[i + 1] + " days</td></tr>").join("") + "</tbody></table>" +
    (ids.length ? '<button class="small danger" type="button" data-fc-reset>Reset flashcards</button>' : "") + "</div></section></div></div>";
}

function exportList() {
  if (state.exportScope === "collection") { const cols = collections(); return (cols[state.collection] || []).map(byId).filter(Boolean); }
  if (state.exportScope === "all") return state.proverbs;
  return filtered();
}

function viewExport() {
  const list = exportList();
  return '<div class="view"><div class="cols c-2"><section class="panel"><header><h2>Reference export</h2><span class="spacer"></span>' + (isPro() ? "" : '<span class="tag pro">PRO</span>') + '</header><div class="body stack">' +
    '<div class="toolbar"><label class="inline">Scope <select id="export-scope"><option value="filtered"' + (state.exportScope === "filtered" ? " selected" : "") + ">Current filtered results (" + filtered().length + ')</option><option value="collection"' + (state.exportScope === "collection" ? " selected" : "") + ">Collection “" + esc(state.collection) + '”</option><option value="all"' + (state.exportScope === "all" ? " selected" : "") + ">Full atlas (" + state.proverbs.length + ")</option></select></label><span class=\"sub muted\">" + list.length + " entries</span></div>" +
    '<div class="export-grid"><div class="export-item"><strong>Markdown reference</strong><p class="small muted">Numbered entries with Persian text, transliteration, literal translation, meaning, equivalent and notes.</p><button class="primary" type="button" data-export="md">Export Markdown</button></div>' +
    '<div class="export-item"><strong>CSV spreadsheet</strong><p class="small muted">UTF-8 with BOM so Persian text opens correctly in Excel.</p><button type="button" data-export="csv">Export CSV</button></div>' +
    '<div class="export-item"><strong>JSON data</strong><p class="small muted">Structured records for research notes or other tools.</p><button type="button" data-export="json">Export JSON</button></div>' +
    '<div class="export-item"><strong>Printable reference</strong><p class="small muted">Print or save as PDF with Persian typography preserved.</p><button type="button" data-export="print">Print</button></div></div>' +
    (isPro() ? "" : '<div class="notice pro">Exports are a Pro workflow. You can preview the printable reference below.</div>') + "</div></section>" +
    '<section class="panel"><header><h2>Markdown preview</h2></header><div class="body"><pre class="preview">' + esc(R.exportMarkdown(list.slice(0, 3)).split("\n").slice(0, 30).join("\n")) + "</pre></div></section></div>" +
    '<section class="panel print-ref"><header><h2>Printable reference</h2><span class="spacer"></span><span class="sub">' + list.length + ' entries</span></header><div class="print-list">' +
    list.map((p, i) => '<article class="print-entry"><div class="pe-n">' + (i + 1) + '</div><div>' + fa(p.fa, "cell-fa") + '<p class="translit small">' + esc(p.transliteration) + "</p>" +
      (locked(p) ? '<p class="small muted">Full entry available with Pro.</p>' : "<p><strong>Literal:</strong> " + esc(p.literal) + "</p><p><strong>Meaning:</strong> " + esc(p.meaning) + "</p><p><strong>English equivalent:</strong> " + esc(p.englishEquivalent) + '</p><p class="small muted">' + esc(R.registerLabel(R.registerOf(p))) + " · " + esc(p.source || "") + "</p>") + "</div></article>").join("") +
    "</div></section></div>";
}

function render() {
  const main = $("#main");
  document.body.classList.toggle("script-naskh", state.script === "naskh");
  main.innerHTML = { reference: viewReference, browse: viewBrowse, collections: viewCollections, flashcards: viewFlashcards, export: viewExport }[state.view]();
  $$(".tab").forEach((t) => t.setAttribute("aria-selected", String(t.dataset.view === state.view)));
  $("#status-left").textContent = state.proverbs.length + " entries · " + state.proverbs.filter((p) => R.registerOf(p) === "literary").length + " literary · " + state.themes.length + " themes · " + (isPro() ? "Pro license active" : "Free tier: " + R.FREE_COUNT + " full entries");
}

function go(view) {
  if (!VIEWS.includes(view)) view = "reference";
  state.view = view;
  if (location.hash.slice(1) !== view) history.replaceState(null, "", "#" + view);
  render();
  $("#main").scrollTop = 0;
}
function openEntry(id) { state.current = id; go("reference"); }

function setTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  $("#theme-toggle").textContent = theme === "dark" ? "Light" : "Dark";
  try { localStorage.setItem(LS.theme, theme); } catch {}
}

function toggleBookmark(id) {
  const p = byId(id);
  if (!p) return;
  if (!isPro() && !requirePro("Bookmark collections")) return;
  let cols = collections();
  const name = state.collection;
  if ((cols[name] || []).includes(id)) { cols = R.removeFromCollection(cols, name, id); toast("Removed from " + name); }
  else { cols = R.addToCollection(cols, name, id); toast("Saved to " + name); }
  save(LS.collections, cols);
  render();
}

function newCollection(id) {
  if (!isPro() && !requirePro("Bookmark collections")) return;
  const name = (prompt("Collection name") || "").trim();
  if (!name) return;
  let cols = collections();
  if (!cols[name]) cols[name] = [];
  if (id) cols = R.addToCollection(cols, name, id);
  save(LS.collections, cols);
  state.collection = name;
  render();
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button, tr[data-open]");
  if (!t) return;
  if (t.classList.contains("tab")) return go(t.dataset.view);
  if (t.id === "theme-toggle") return setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  if (t.id === "help-btn") return $("#help").showModal();
  if (t.hasAttribute("data-close")) return $("#help").close();
  if (t.dataset.unlock) return requirePro(t.dataset.unlock);
  if (t.hasAttribute("data-script-toggle")) { state.script = state.script === "nastaliq" ? "naskh" : "nastaliq"; return render(); }
  if (t.dataset.open) return openEntry(t.dataset.open);
  if (t.dataset.navEntry) {
    const list = filtered();
    const i = list.findIndex((p) => p.id === state.current);
    if (!list.length) return;
    state.current = list[(i + Number(t.dataset.navEntry) + list.length) % list.length].id;
    return render();
  }
  if (t.dataset.bookmark) return toggleBookmark(t.dataset.bookmark);
  if (t.hasAttribute("data-new-collection")) return newCollection(t.dataset.newCollection);
  if (t.dataset.coll) { state.collection = t.dataset.coll; return render(); }
  if (t.dataset.uncoll) { save(LS.collections, R.removeFromCollection(collections(), state.collection, t.dataset.uncoll)); return render(); }
  if (t.dataset.delColl) { const cols = collections(); delete cols[t.dataset.delColl]; save(LS.collections, cols); state.collection = "Bookmarks"; return render(); }
  if (t.dataset.card) {
    const cards = load(LS.cards, {});
    if (!cards[t.dataset.card]) { cards[t.dataset.card] = R.newFlashcard(t.dataset.card, today()); save(LS.cards, cards); toast("Added to flashcards"); }
    else toast("Already in flashcards");
    return render();
  }
  if (t.dataset.copy) {
    const p = byId(t.dataset.copy);
    const text = p.fa + "\n" + p.transliteration + "\nLiteral: " + p.literal + "\nMeaning: " + p.meaning + "\nEnglish equivalent: " + p.englishEquivalent + "\nSource: " + (p.source || "");
    if (navigator.clipboard) navigator.clipboard.writeText(text).then(() => toast("Citation copied"), () => toast("Copy failed"));
    return;
  }
  if (t.hasAttribute("data-fc-reveal")) { state.cardRevealed = true; return render(); }
  if (t.dataset.fc) {
    const cards = load(LS.cards, {});
    cards[state.cardCurrent] = R.reviewFlashcard(cards[state.cardCurrent], t.dataset.fc === "1", today());
    save(LS.cards, cards); state.cardRevealed = false; state.cardCurrent = null; return render();
  }
  if (t.hasAttribute("data-fc-dir")) { state.cardDir = state.cardDir === "fa-en" ? "en-fa" : "fa-en"; state.cardRevealed = false; return render(); }
  if (t.dataset.fcLoad) {
    const kind = t.dataset.fcLoad;
    if (kind !== "free" && !isPro() && !requirePro("Full flashcard decks")) return;
    let list = state.proverbs;
    if (kind === "free") list = state.proverbs.slice(0, R.FREE_COUNT);
    if (kind === "literary") list = state.proverbs.filter((p) => R.registerOf(p) === "literary");
    if (kind === "collection") list = (collections()[state.collection] || []).map(byId).filter(Boolean);
    const cards = load(LS.cards, {});
    list.forEach((p) => { if (!cards[p.id]) cards[p.id] = R.newFlashcard(p.id, today()); });
    save(LS.cards, cards); toast("Deck updated"); return render();
  }
  if (t.hasAttribute("data-fc-reset")) { save(LS.cards, {}); state.cardCurrent = null; return render(); }
  if (t.dataset.exportColl) {
    if (!isPro() && !requirePro("Collection export")) return;
    const items = (collections()[state.collection] || []).map(byId).filter(Boolean);
    if (t.dataset.exportColl === "md") download("persian-collection.md", R.exportMarkdown(items, state.collection), "text/markdown");
    else download("persian-collection.csv", R.exportCsv(items), "text/csv");
    return;
  }
  if (t.dataset.export) {
    if (!isPro() && !requirePro("Reference export")) return;
    const list = exportList();
    if (t.dataset.export === "md") download("persian-proverb-reference.md", R.exportMarkdown(list), "text/markdown");
    if (t.dataset.export === "csv") download("persian-proverb-reference.csv", R.exportCsv(list), "text/csv");
    if (t.dataset.export === "json") download("persian-proverb-reference.json", R.exportJson(list), "application/json");
    if (t.dataset.export === "print") window.print();
  }
});

function rerenderKeep(id) { const el = $("#" + id); const pos = el ? el.selectionStart : null; render(); const n = $("#" + id); if (n) { n.focus(); if (pos != null && n.setSelectionRange) n.setSelectionRange(pos, pos); } }
document.addEventListener("input", (e) => {
  if (e.target.id === "q") { state.q = e.target.value; rerenderKeep("q"); }
  if (e.target.dataset && e.target.dataset.note) { const notes = load(LS.notes, {}); notes[e.target.dataset.note] = e.target.value; save(LS.notes, notes); }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "theme") { state.theme = t.value; render(); }
  if (t.id === "register") { state.register = t.value; render(); }
  if (t.id === "source") { state.source = t.value; render(); }
  if (t.id === "sort") { state.sort = t.value; render(); }
  if (t.id === "bm-collection") { state.collection = t.value; render(); }
  if (t.id === "export-scope") { state.exportScope = t.value; render(); }
});

document.addEventListener("keydown", (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
  if (e.key === "Escape" && typing) { document.activeElement.blur(); return; }
  if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (/^[1-5]$/.test(e.key)) return go(VIEWS[Number(e.key) - 1]);
  if (e.key === "/") { e.preventDefault(); if (!$("#q")) go("reference"); setTimeout(() => $("#q") && $("#q").focus(), 0); return; }
  if (e.key === "?") return $("#help").showModal();
  if (e.key === "d" || e.key === "D") return setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark");
  if (state.view === "reference" && (e.key === "j" || e.key === "k")) {
    const list = filtered(); const i = list.findIndex((p) => p.id === state.current);
    if (list.length) { state.current = list[(i + (e.key === "j" ? 1 : -1) + list.length) % list.length].id; render(); }
  }
  if (state.view === "reference" && (e.key === "b" || e.key === "B") && state.current) toggleBookmark(state.current);
  if (state.view === "flashcards" && e.key === " " && !state.cardRevealed) { e.preventDefault(); state.cardRevealed = true; render(); }
});

async function start() {
  let theme = "dark";
  try { theme = localStorage.getItem(LS.theme) || "dark"; } catch {}
  setTheme(theme);
  const [pd, td] = await Promise.all([fetch("data/proverbs.json").then((r) => r.json()), fetch("data/themes.json").then((r) => r.json())]);
  state.proverbs = pd.proverbs || pd;
  state.themes = td.themes || td;
  state.current = state.proverbs[0].id;
  if (window.ClayFolksPro && window.ClayFolksProConfig) {
    const cfg = window.ClayFolksProConfig;
    state.pro = window.ClayFolksPro.init({
      app: cfg.slug, buyAppUrl: cfg.buyAppUrl, buyBundleUrl: cfg.buyBundleUrl, buyAllUrl: cfg.buyAllUrl, mount: "#pro-slot",
      freeLabel: "Free tier · " + R.FREE_COUNT + " of " + state.proverbs.length + " entries",
      onChange: function () { render(); },
    });
  }
  go(location.hash.slice(1) || "reference");
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
}
start().catch((err) => { $("#main").innerHTML = '<div class="view"><p>Could not load the reference: ' + esc(err.message) + "</p></div>"; });
