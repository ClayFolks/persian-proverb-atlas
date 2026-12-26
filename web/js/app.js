// Made by Farbod Yekta.
/**
 * Persian Proverb Atlas web app.
 * Hash-routed views: today, explore, quiz, saved, api.
 * Data comes from the live REST API when the Node server is running, and from
 * the static JSON files (data/ and api/) on GitHub Pages.
 */
import * as core from "./core.js";

const STORE = {
  favs: "ppa.favorites",
  theme: "ppa.theme",
  best: "ppa.quizBest",
};

const state = {
  proverbs: [],
  themes: [],
  source: "static",
  favs: loadJSON(STORE.favs, []),
  query: "",
  theme: "all",
  showAll: false,
  heroMode: "meaning",
  heroId: null,
  quiz: null,
};

const view = document.getElementById("view");

/* ---------------- ClayFolks Pro gate ---------------- */
const FREE_COUNT = 16; // ~25% of the 65-proverb atlas stays free
let pro = null;
function isPro() { return Boolean(pro && pro.isUnlocked()); }
function needPro(name) { return pro ? pro.requirePro(name) : false; }
function freeIds() { return new Set(state.proverbs.slice(0, FREE_COUNT).map((p) => p.id)); }
function isLockedProverb(p) { return !isPro() && !freeIds().has(p.id); }
function lockPanel(title, text) {
  return window.ClayFolksGate ? window.ClayFolksGate.panel(title, text) : "";
}

/* ---------------- storage ---------------- */
function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}
function saveJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
}

/* ---------------- data loading ---------------- */
async function getJSON(url, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs || 4000);
  try {
    const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const type = res.headers.get("content-type") || "";
    if (type.indexOf("json") === -1) throw new Error("Not JSON");
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function loadData() {
  try {
    const health = await getJSON("api/health", 1200);
    if (health && health.status === "ok") {
      const [p, t] = await Promise.all([getJSON("api/proverbs?limit=1000"), getJSON("api/themes")]);
      state.proverbs = p.items;
      state.themes = t.themes;
      state.source = "api";
      return;
    }
  } catch (e) { /* no live server, use static files */ }
  const [dataset, themes] = await Promise.all([getJSON("data/proverbs.json", 10000), getJSON("data/themes.json", 10000)]);
  state.proverbs = dataset.proverbs;
  state.themes = core.themeCounts(dataset.proverbs, themes.themes);
  state.source = "static";
}

/* ---------------- helpers ---------------- */
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function themeName(id) {
  const t = state.themes.find((x) => x.id === id);
  return t ? t.name : id;
}
function isFav(id) { return state.favs.indexOf(id) !== -1; }
function toggleFav(id) {
  state.favs = isFav(id) ? state.favs.filter((x) => x !== id) : state.favs.concat([id]);
  saveJSON(STORE.favs, state.favs);
  updateSavedCount();
  toast(isFav(id) ? "Saved to favorites" : "Removed from favorites");
}
function updateSavedCount() {
  const el = document.getElementById("saved-count");
  el.hidden = state.favs.length === 0;
  el.textContent = String(state.favs.length);
}
let toastTimer;
function toast(msg) {
  const el = document.getElementById("toast");
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
}
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("Copied to clipboard");
  } catch (e) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); toast("Copied to clipboard"); } catch (err) { toast("Copy failed"); }
    ta.remove();
  }
}
function proverbText(p) {
  return p.fa + "\n" + p.transliteration + "\nLiteral: " + p.literal + "\nMeaning: " + p.meaning + "\nEnglish equivalent: " + p.englishEquivalent;
}
async function shareProverb(p) {
  const text = proverbText(p);
  if (navigator.share) {
    try { await navigator.share({ title: "Persian Proverb Atlas", text }); return; } catch (e) { /* cancelled */ }
  }
  copyText(text);
}
function download(filename, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function formatDate(day) {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
}

/* ---------------- proverb card ---------------- */
function cardHTML(p, opts) {
  const o = opts || {};
  const fav = isFav(p.id);
  const mode = state.showAll ? "both" : "compare";
  return '<article class="card" data-id="' + esc(p.id) + '">' +
    '<div class="card-head">' +
      '<p class="card-fa" lang="fa" dir="rtl">' + esc(p.fa) + "</p>" +
      '<button class="fav-btn' + (fav ? " on" : "") + '" type="button" data-action="fav" aria-pressed="' + fav + '" aria-label="' + (fav ? "Remove from" : "Save to") + ' favorites" title="Favorite">' + (fav ? "♥" : "♡") + "</button>" +
    "</div>" +
    '<p class="translit">' + esc(p.transliteration) + "</p>" +
    '<div class="compare" data-mode="' + mode + '">' +
      '<div class="side"><span class="k">Literal</span><p>' + esc(p.literal) + "</p></div>" +
      '<div class="side real"><span class="k">Real meaning</span><p>' + esc(p.meaning) + "</p></div>" +
    "</div>" +
    '<div class="equiv"><span class="arrow">≈</span><span><span class="muted">English:</span> <b>' + esc(p.englishEquivalent) + "</b></span></div>" +
    '<div class="details"' + (o.open && isPro() ? "" : " hidden") + ">" +
      (p.example ? '<div class="example"><p class="fa" lang="fa" dir="rtl">' + esc(p.example.fa) + '</p><p class="muted">' + esc(p.example.en) + "</p></div>" : "") +
      (p.note ? '<p class="note">' + esc(p.note) + "</p>" : "") +
      '<span class="source-tag">Source: ' + esc(p.source) + "</span>" +
    "</div>" +
    '<div class="card-actions">' +
      '<button class="btn small" type="button" data-action="details" aria-expanded="' + (o.open && isPro() ? "true" : "false") + '">' + (o.open && isPro() ? "Hide details" : "Example & notes") + (isPro() ? "" : " " + (window.ClayFolksGate ? window.ClayFolksGate.pill : "🔒 Pro")) + "</button>" +
      '<button class="btn small" type="button" data-action="copy">Copy</button>' +
    "</div>" +
    '<div class="tags">' + p.themes.map((t) => '<button class="tag" type="button" data-action="theme" data-theme="' + esc(t) + '">' + esc(themeName(t)) + "</button>").join("") + "</div>" +
  "</article>";
}

function bindCards(root) {
  root.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-action]");
    if (!btn || !root.contains(btn)) return;
    const card = btn.closest(".card");
    const p = card ? core.getProverb(state.proverbs, card.dataset.id) : null;
    const action = btn.dataset.action;
    if (action === "fav" && p) {
      toggleFav(p.id);
      const on = isFav(p.id);
      btn.classList.toggle("on", on);
      btn.textContent = on ? "♥" : "♡";
      btn.setAttribute("aria-pressed", String(on));
      if (btn.dataset.rerender) render();
    } else if (action === "details" && card) {
      if (!isPro()) { needPro("Examples, usage notes and sources"); return; }
      const d = card.querySelector(".details");
      d.hidden = !d.hidden;
      btn.textContent = d.hidden ? "Example & notes" : "Hide details";
      btn.setAttribute("aria-expanded", String(!d.hidden));
    } else if (action === "copy" && p) {
      copyText(proverbText(p));
    } else if (action === "theme") {
      state.theme = btn.dataset.theme;
      state.query = "";
      if (location.hash !== "#/explore") location.hash = "#/explore"; else render();
    }
  });
}

/* ---------------- views ---------------- */
function renderToday() {
  const day = core.isoDay(new Date());
  const today = core.proverbOfTheDay(state.proverbs, day);
  const hero = state.heroId ? core.getProverb(state.proverbs, state.heroId) || today : today;
  const isToday = hero.id === today.id;
  const related = core.relatedProverbs(state.proverbs, hero, 3);
  const sources = new Set(state.proverbs.map((p) => p.source)).size;
  const fav = isFav(hero.id);
  const meaningText = state.heroMode === "literal" ? hero.literal : state.heroMode === "english" ? hero.englishEquivalent : hero.meaning;
  const meaningLabel = state.heroMode === "literal" ? "Literal translation" : state.heroMode === "english" ? "Closest English proverb" : "Real meaning";

  view.innerHTML =
    '<section class="hero" aria-labelledby="hero-title">' +
      '<div class="hero-top">' +
        '<div><p class="eyebrow" id="hero-title">' + (isToday ? "Proverb of the day" : "Random proverb") + "</p>" +
        '<span class="hero-date">' + (isToday ? esc(formatDate(day)) : "From the atlas") + "</span></div>" +
        '<span class="chip">' + esc(hero.source) + "</span>" +
      "</div>" +
      '<p class="hero-fa" lang="fa" dir="rtl">' + esc(hero.fa) + "</p>" +
      '<p class="translit">' + esc(hero.transliteration) + "</p>" +
      '<div class="meaning-switch" role="group" aria-label="Show literal or real meaning">' +
        ["literal", "meaning", "english"].map((m) => '<button type="button" data-hero-mode="' + m + '" aria-pressed="' + (state.heroMode === m) + '">' + ({ literal: "Literal", meaning: "Real meaning", english: "English equivalent" }[m]) + "</button>").join("") +
      "</div>" +
      '<p class="hero-meaning"><span class="label">' + meaningLabel + "</span>" + esc(meaningText) + "</p>" +
      (hero.note ? '<p class="hero-date">' + esc(hero.note) + "</p>" : "") +
      '<div class="hero-actions">' +
        '<button class="btn ghost-light' + (fav ? " saved" : "") + '" type="button" data-hero="fav">' + (fav ? "♥ Saved" : "♡ Save") + "</button>" +
        '<button class="btn ghost-light" type="button" data-hero="copy">Copy</button>' +
        '<button class="btn ghost-light" type="button" data-hero="share">Share</button>' +
        '<button class="btn ghost-light" type="button" data-hero="random">Surprise me</button>' +
        (isToday ? "" : '<button class="btn ghost-light" type="button" data-hero="today">Back to today</button>') +
      "</div>" +
    "</section>" +
    '<div class="stats">' +
      '<div class="stat"><b>' + state.proverbs.length + "</b><span>Persian proverbs & idioms</span></div>" +
      '<div class="stat"><b>' + state.themes.length + "</b><span>themes, from wisdom to humor</span></div>" +
      '<div class="stat"><b>' + sources + "</b><span>folk and classical sources</span></div>" +
      '<div class="stat"><b>' + state.favs.length + "</b><span>saved favorites</span></div>" +
    "</div>" +
    '<div class="section-head"><div><p class="eyebrow">Literal vs. real</p><h2>Related proverbs</h2></div><a class="btn" href="#/explore">Explore all →</a></div>' +
    '<div class="grid" id="related">' + related.map((p) => cardHTML(p)).join("") + "</div>";

  view.querySelectorAll("[data-hero-mode]").forEach((b) => b.addEventListener("click", () => { state.heroMode = b.dataset.heroMode; renderToday(); }));
  view.querySelectorAll("[data-hero]").forEach((b) => b.addEventListener("click", () => {
    const a = b.dataset.hero;
    if (a === "fav") { toggleFav(hero.id); renderToday(); }
    if (a === "copy") copyText(proverbText(hero));
    if (a === "share") shareProverb(hero);
    if (a === "random") {
      const pool = isPro() ? state.proverbs : state.proverbs.slice(0, FREE_COUNT);
      let pick = core.randomProverb(pool);
      if (pool.length > 1) while (pick.id === hero.id) pick = core.randomProverb(pool);
      state.heroId = pick.id;
      renderToday();
    }
    if (a === "today") { state.heroId = null; renderToday(); }
  }));
  bindCards(view.querySelector("#related"));
}

function chipsHTML() {
  return '<div class="chips" role="group" aria-label="Filter by theme">' +
    '<button class="chip" type="button" data-theme="all" aria-pressed="' + (state.theme === "all") + '">All<span class="count">' + state.proverbs.length + "</span></button>" +
    state.themes.map((t) => '<button class="chip" type="button" data-theme="' + esc(t.id) + '" aria-pressed="' + (state.theme === t.id) + '">' + esc(t.name) + '<span class="fa-inline" lang="fa">' + esc(t.fa) + '</span><span class="count">' + t.count + "</span></button>").join("") +
    "</div>";
}

function renderExplore() {
  view.innerHTML =
    '<p class="eyebrow">Literal vs. real meaning explorer</p>' +
    "<h1>Explore the atlas</h1>" +
    '<p class="muted">Search in Persian, transliteration, English meanings, or English equivalents. Each card sets the vivid literal image beside what the proverb really means.</p>' +
    '<div class="toolbar">' +
      '<div class="search-wrap"><input id="search" type="search" placeholder="Search: صبر, sabr, patience, sour grapes…" value="' + esc(state.query) + '" aria-label="Search proverbs" autocomplete="off"></div>' +
      chipsHTML() +
    "</div>" +
    '<div class="result-line"><span id="result-count"></span>' +
      '<span style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="segmented" role="group" aria-label="Card layout">' +
        '<button type="button" data-layout="compare" aria-pressed="' + !state.showAll + '">Compare</button>' +
        '<button type="button" data-layout="details" aria-pressed="' + state.showAll + '">With details</button>' +
      "</span>" +
      '<button class="btn small" type="button" id="shuffle">Shuffle</button></span>' +
    "</div>" +
    '<div class="grid" id="results"></div>';

  const results = view.querySelector("#results");
  let order = null;
  const paint = () => {
    let list = core.filterProverbs(state.proverbs, { q: state.query, theme: state.theme });
    if (order) list = list.slice().sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    const lockedCount = list.filter((p) => isLockedProverb(p)).length;
    if (!isPro()) list = list.filter((p) => !isLockedProverb(p));
    view.querySelector("#result-count").textContent = list.length + (list.length === 1 ? " proverb" : " proverbs") + (state.theme !== "all" ? " in " + themeName(state.theme) : "") + (lockedCount ? " · " + lockedCount + " more in Pro" : "");
    results.innerHTML = (list.length
      ? list.map((p) => cardHTML(p, { open: state.showAll })).join("")
      : '<div class="empty" style="grid-column:1/-1">No free proverbs match. ' + (lockedCount ? "More matches are in the Pro atlas." : "Try another word or theme.") + "</div>") +
      (lockedCount ? '<div style="grid-column:1/-1">' + lockPanel(lockedCount + " more proverbs in the full atlas", "Unlock Pro to browse, search and study all " + state.proverbs.length + " Persian proverbs and idioms.") + "</div>" : "");
  };
  paint();

  view.querySelector("#search").addEventListener("input", (e) => { state.query = e.target.value; paint(); });
  view.querySelector(".chips").addEventListener("click", (e) => {
    const b = e.target.closest("[data-theme]");
    if (!b) return;
    state.theme = b.dataset.theme;
    view.querySelectorAll(".chips .chip").forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.theme === state.theme)));
    paint();
  });
  view.querySelectorAll("[data-layout]").forEach((b) => {
    if (b.dataset.layout === "details" && !isPro() && window.ClayFolksGate) b.insertAdjacentHTML("beforeend", " " + window.ClayFolksGate.pill);
    b.addEventListener("click", () => {
    if (b.dataset.layout === "details" && !isPro()) { needPro("The \"With details\" layout"); return; }
    state.showAll = b.dataset.layout === "details";
    view.querySelectorAll("[data-layout]").forEach((c) => c.setAttribute("aria-pressed", String((c.dataset.layout === "details") === state.showAll)));
    paint();
    });
  });
  view.querySelector("#shuffle").addEventListener("click", () => {
    order = state.proverbs.map((p) => p.id).sort(() => Math.random() - 0.5);
    paint();
  });
  bindCards(results);
}

/* ---------------- quiz ---------------- */
const QUIZ_LENGTH = 10;

function startQuiz(mode) {
  if (mode === "english" && !isPro()) { needPro("Match the English proverb quiz"); return; }
  const pool = isPro() ? state.proverbs : state.proverbs.slice(0, FREE_COUNT);
  state.quiz = {
    mode,
    questions: core.buildQuiz(pool, { count: QUIZ_LENGTH, mode, seed: String(Date.now()) + Math.random() }),
    index: 0,
    score: 0,
    streak: 0,
    bestStreak: 0,
    answered: null,
  };
  renderQuiz();
}

function renderQuiz() {
  const q = state.quiz;
  if (!q) {
    const best = loadJSON(STORE.best, { meaning: 0, english: 0 });
    view.innerHTML =
      '<div class="quiz-wrap">' +
        '<p class="eyebrow">Quiz & match mode</p><h1>How well do you read between the lines?</h1>' +
        '<p class="muted">Ten rounds. Read the Persian proverb and its literal image, then pick the real meaning or the matching English proverb. Build a streak and beat your best.</p>' +
        '<div class="grid" style="margin-top:18px">' +
          '<div class="card"><h3>Guess the meaning</h3><p class="muted">Choose what the proverb really means.</p><p>Best: <b>' + (best.meaning || 0) + " / " + QUIZ_LENGTH + '</b></p><button class="btn primary" type="button" data-start="meaning">Start</button></div>' +
          '<div class="card"><h3>Match the English proverb</h3><p class="muted">Choose the closest English proverb.</p><p>Best: <b>' + (best.english || 0) + " / " + QUIZ_LENGTH + '</b></p><button class="btn primary" type="button" data-start="english">Start</button></div>' +
        "</div>" +
      "</div>";
    if (!isPro()) {
      const eb = view.querySelector('[data-start="english"]');
      if (eb && window.ClayFolksGate) eb.insertAdjacentHTML("beforebegin", window.ClayFolksGate.pill + " ");
    }
    view.querySelectorAll("[data-start]").forEach((b) => b.addEventListener("click", () => startQuiz(b.dataset.start)));
    return;
  }

  if (q.index >= q.questions.length) {
    const best = loadJSON(STORE.best, { meaning: 0, english: 0 });
    const isBest = q.score > (best[q.mode] || 0);
    if (isBest) { best[q.mode] = q.score; saveJSON(STORE.best, best); }
    const rank = q.score === QUIZ_LENGTH ? "Master of meanings" : q.score >= 7 ? "Sharp reader" : q.score >= 4 ? "Curious learner" : "Just getting started";
    view.innerHTML =
      '<div class="quiz-wrap"><div class="quiz-card result-card">' +
        '<p class="eyebrow">Round complete</p><div class="score-big">' + q.score + " / " + q.questions.length + "</div>" +
        "<h2>" + rank + "</h2>" +
        '<p class="muted">Best streak: ' + q.bestStreak + (isBest ? " · New personal best!" : "") + "</p>" +
        '<div class="hero-actions" style="justify-content:center">' +
          '<button class="btn primary" type="button" data-again>Play again</button>' +
          '<button class="btn" type="button" data-menu>Change mode</button>' +
          '<a class="btn" href="#/explore">Review the atlas</a>' +
        "</div>" +
      "</div></div>";
    view.querySelector("[data-again]").addEventListener("click", () => startQuiz(q.mode));
    view.querySelector("[data-menu]").addEventListener("click", () => { state.quiz = null; renderQuiz(); });
    return;
  }

  const item = q.questions[q.index];
  const answered = q.answered;
  view.innerHTML =
    '<div class="quiz-wrap">' +
      '<div class="quiz-bar">' +
        '<div><p class="eyebrow">' + esc(core.QUIZ_MODES[q.mode].label) + '</p><b>Question ' + (q.index + 1) + " of " + q.questions.length + "</b></div>" +
        '<div class="quiz-stats"><span>Score <b>' + q.score + '</b></span><span>Streak <b>' + q.streak + "</b>🔥</span></div>" +
      "</div>" +
      '<div class="progress"><i style="width:' + ((q.index + (answered != null ? 1 : 0)) / q.questions.length * 100) + '%"></i></div>' +
      '<div class="quiz-card">' +
        '<p class="quiz-fa" lang="fa" dir="rtl">' + esc(item.fa) + "</p>" +
        '<p class="translit" style="text-align:center">' + esc(item.transliteration) + "</p>" +
        '<p class="quiz-literal">Literal: ' + esc(item.literal) + "</p>" +
        '<p style="font-weight:600">' + esc(item.prompt) + "</p>" +
        '<div class="options">' + item.options.map((opt, i) => {
          let cls = "";
          if (answered != null) {
            if (i === item.answerIndex) cls = " correct";
            else if (i === answered) cls = " wrong";
          }
          return '<button class="option' + cls + '" type="button" data-opt="' + i + '"' + (answered != null ? " disabled" : "") + '><span class="letter">' + "ABCD"[i] + "</span><span>" + esc(opt) + "</span></button>";
        }).join("") + "</div>" +
        (answered != null
          ? '<div class="explain"><b>' + (answered === item.answerIndex ? "Correct!" : "Not quite.") + "</b>" +
            '<p lang="fa" dir="rtl" class="fa">' + esc(item.fa) + "</p>" +
            "<p>" + esc(item.explanation) + "</p>" +
            '<p class="muted">English equivalent: <b>' + esc(item.englishEquivalent) + "</b></p></div>" +
            '<div class="quiz-next"><button class="btn primary" type="button" data-next>' + (q.index + 1 < q.questions.length ? "Next →" : "See results") + "</button></div>"
          : "") +
      "</div>" +
    "</div>";

  view.querySelectorAll("[data-opt]").forEach((b) => b.addEventListener("click", () => {
    const i = Number(b.dataset.opt);
    q.answered = i;
    if (i === item.answerIndex) { q.score++; q.streak++; q.bestStreak = Math.max(q.bestStreak, q.streak); }
    else q.streak = 0;
    renderQuiz();
  }));
  const next = view.querySelector("[data-next]");
  if (next) next.addEventListener("click", () => { q.index++; q.answered = null; renderQuiz(); });
}

/* ---------------- saved ---------------- */
function renderSaved() {
  const list = state.favs.map((id) => core.getProverb(state.proverbs, id)).filter(Boolean);
  view.innerHTML =
    '<p class="eyebrow">Bookmarks</p><h1>Saved proverbs</h1>' +
    '<p class="muted">Favorites are stored only in this browser.</p>' +
    '<div class="result-line"><span>' + list.length + (list.length === 1 ? " saved proverb" : " saved proverbs") + "</span>" +
      '<span style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="btn small" type="button" id="export"' + (list.length ? "" : " disabled") + ">Export JSON</button>" +
        '<button class="btn small" type="button" id="clear"' + (list.length ? "" : " disabled") + ">Clear all</button>" +
      "</span></div>" +
    (list.length
      ? '<div class="grid" id="saved-grid">' + list.map((p) => cardHTML(p)).join("") + "</div>"
      : '<div class="empty">Nothing saved yet. Tap ♡ on any proverb to keep it here.</div>');
  const grid = view.querySelector("#saved-grid");
  if (grid) {
    grid.addEventListener("click", (e) => {
      const b = e.target.closest('[data-action="fav"]');
      if (b) setTimeout(renderSaved, 0);
    });
    bindCards(grid);
  }
  if (!isPro() && window.ClayFolksGate) view.querySelector("#export").insertAdjacentHTML("beforeend", " " + window.ClayFolksGate.pill);
  view.querySelector("#export").addEventListener("click", () => {
    if (!isPro()) { needPro("Export favorites"); return; }
    download("persian-proverb-atlas-favorites.json", { exported: new Date().toISOString(), count: list.length, favorites: list });
    toast("Favorites exported");
  });
  view.querySelector("#clear").addEventListener("click", () => {
    state.favs = [];
    saveJSON(STORE.favs, state.favs);
    updateSavedCount();
    renderSaved();
  });
}

/* ---------------- API explorer ---------------- */
const API_ENDPOINTS = [
  { id: "index", label: "api/", staticPath: "api/index.json", livePath: "api/health", desc: "Endpoint index / health" },
  { id: "proverbs", label: "api/proverbs.json", staticPath: "api/proverbs.json", livePath: "api/proverbs", desc: "All proverbs" },
  { id: "themes", label: "api/themes.json", staticPath: "api/themes.json", livePath: "api/themes", desc: "Themes with counts" },
  { id: "daily", label: "api/daily.json", staticPath: "api/daily.json", livePath: "api/daily", desc: "Proverb of the day" },
  { id: "random", label: "api/random.json", staticPath: "api/random.json", livePath: "api/proverbs/random", desc: "A random proverb" },
  { id: "one", label: "api/proverbs/ghatre-ghatre.json", staticPath: "api/proverbs/ghatre-ghatre.json", livePath: "api/proverbs/ghatre-ghatre", desc: "One proverb by id" },
  { id: "search", label: "api/proverbs?theme=patience", staticPath: "api/proverbs.json", livePath: "api/proverbs?theme=patience", desc: "Filter by theme (live API filters; static returns all)" },
  { id: "quiz", label: "api/quiz?count=3", staticPath: "api/proverbs.json", livePath: "api/quiz?count=3&seed=demo", desc: "Quiz questions (live API only)" },
];

function renderApi() {
  if (!isPro()) {
    view.innerHTML = '<p class="eyebrow">REST API explorer</p><h1>Browse the JSON</h1>' +
      lockPanel("REST API Explorer", "Try every JSON endpoint, inspect responses, timings and payload sizes, and copy results with Pro.");
    return;
  }
  view.innerHTML =
    '<p class="eyebrow">REST API explorer</p><h1>Browse the JSON</h1>' +
    '<p class="muted">The dataset is published as read-only RESTful JSON. On GitHub Pages the static files under <code>api/</code> answer directly; when the Node server (<code>npm start</code>) is running, the live endpoints add search, filters, random picks and quizzes.</p>' +
    '<div class="api-layout">' +
      '<div class="api-list">' + API_ENDPOINTS.map((e, i) => '<button class="api-item' + (i === 1 ? " active" : "") + '" type="button" data-ep="' + e.id + '"><code>' + esc(e.label) + "</code><small>" + esc(e.desc) + "</small></button>").join("") + "</div>" +
      '<div class="api-panel">' +
        '<div class="api-url"><input id="api-url" aria-label="Endpoint URL" spellcheck="false"><button class="btn small primary" type="button" id="api-fetch">Fetch</button><button class="btn small" type="button" id="api-copy">Copy JSON</button></div>' +
        '<div class="api-meta" id="api-meta"></div>' +
        '<pre class="code" id="api-out">Loading…</pre>' +
      "</div>" +
    "</div>" +
    '<div class="section-head"><h2>Endpoints</h2></div>' +
    '<div class="table-scroll"><table class="endpoint-table"><thead><tr><th>Live REST API (Node)</th><th>Static JSON (GitHub Pages)</th><th>Description</th></tr></thead><tbody>' +
      [
        ["GET /api/health", "api/index.json", "Service status and counts"],
        ["GET /api/proverbs?q=&theme=&limit=&offset=", "api/proverbs.json", "All proverbs, with search, theme filter and paging"],
        ["GET /api/proverbs/:id", "api/proverbs/{id}.json", "One proverb plus related ids"],
        ["GET /api/proverbs/random?theme=", "api/random.json", "A random proverb"],
        ["GET /api/themes", "api/themes.json", "Themes with Persian names and counts"],
        ["GET /api/themes/:id", "api/themes.json", "One theme and its proverbs"],
        ["GET /api/daily?date=YYYY-MM-DD", "api/daily.json", "Proverb of the day"],
        ["GET /api/quiz?count=&mode=&seed=", "—", "Multiple-choice quiz"],
        ["GET /api/search?q=", "api/proverbs.json", "Search across all fields"],
      ].map((r) => "<tr><td><code>" + esc(r[0]) + "</code></td><td><code>" + esc(r[1]) + "</code></td><td>" + esc(r[2]) + "</td></tr>").join("") +
    "</tbody></table></div>";

  const input = view.querySelector("#api-url");
  const out = view.querySelector("#api-out");
  const meta = view.querySelector("#api-meta");
  let current = API_ENDPOINTS[1];

  const run = async (url) => {
    out.textContent = "Loading…";
    meta.innerHTML = "";
    const t0 = performance.now();
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const text = await res.text();
      const ms = Math.round(performance.now() - t0);
      let pretty = text;
      try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch (e) { /* not JSON */ }
      out.textContent = pretty.length > 60000 ? pretty.slice(0, 60000) + "\n… (truncated)" : pretty;
      meta.innerHTML = '<span class="' + (res.ok ? "ok" : "bad") + '">HTTP ' + res.status + "</span><span>" + ms + " ms</span><span>" + esc(res.headers.get("content-type") || "") + "</span><span>" + text.length.toLocaleString() + " bytes</span>";
    } catch (e) {
      out.textContent = "Request failed: " + e.message + "\nIf you are offline, the cached JSON is still available after the first visit.";
      meta.innerHTML = '<span class="bad">Offline or blocked</span>';
    }
  };

  const select = (ep) => {
    current = ep;
    const path = state.source === "api" ? ep.livePath : ep.staticPath;
    input.value = new URL(path, location.href).href;
    view.querySelectorAll(".api-item").forEach((b) => b.classList.toggle("active", b.dataset.ep === ep.id));
    run(input.value);
  };

  view.querySelector(".api-list").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ep]");
    if (b) select(API_ENDPOINTS.find((x) => x.id === b.dataset.ep));
  });
  view.querySelector("#api-fetch").addEventListener("click", () => run(input.value));
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") run(input.value); });
  view.querySelector("#api-copy").addEventListener("click", () => copyText(out.textContent));
  select(current);
}

/* ---------------- routing & theme ---------------- */
function route() {
  const h = (location.hash || "#/today").replace(/^#\/?/, "").split("?")[0];
  return ["today", "explore", "quiz", "saved", "api"].indexOf(h) !== -1 ? h : "today";
}

function render() {
  const r = route();
  document.querySelectorAll('.nav a[data-nav="api"]').forEach((a) => window.ClayFolksGate && window.ClayFolksGate.markTab(a, !isPro()));
  document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.nav === r));
  if (r === "today") renderToday();
  else if (r === "explore") renderExplore();
  else if (r === "quiz") renderQuiz();
  else if (r === "saved") renderSaved();
  else if (r === "api") renderApi();
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0c1024" : "#1b2a6b");
}

function initTheme() {
  const saved = loadJSON(STORE.theme, null);
  const prefersDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  applyTheme(saved || (prefersDark ? "dark" : "light"));
  document.getElementById("theme-toggle").addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    saveJSON(STORE.theme, next);
  });
}

async function main() {
  initTheme();
  if (window.ClayFolksPro && window.ClayFolksProConfig) {
    const cfg = window.ClayFolksProConfig;
    pro = window.ClayFolksPro.init({
      app: cfg.slug,
      buyBundleUrl: cfg.buyBundleUrl,
      buyAllUrl: cfg.buyAllUrl,
      mount: ".top-actions",
      freeLabel: "Free Mode",
      onChange: () => { if (state.proverbs.length) render(); },
    });
    const slot = pro.badge;
    if (slot && slot.parentNode) slot.parentNode.insertBefore(slot, slot.parentNode.firstChild);
  }
  try {
    await loadData();
  } catch (e) {
    view.innerHTML = '<div class="empty">Could not load the proverb data. Please reload the page.</div>';
    return;
  }
  const badge = document.getElementById("source-badge");
  badge.textContent = state.source === "api" ? "● Live REST API" : "● Static JSON";
  badge.classList.toggle("live", state.source === "api");
  updateSavedCount();
  window.addEventListener("hashchange", () => { render(); view.focus({ preventScroll: true }); window.scrollTo(0, 0); });
  render();
  if ("serviceWorker" in navigator && location.protocol.indexOf("http") === 0) {
    window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
  }
}

main();
