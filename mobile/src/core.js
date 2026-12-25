// Made by Farbod Yekta.
/**
 * Persian Proverb Atlas: shared pure logic.
 * Used by the web app (ES module), the REST API (Node) and, as a copy, by the
 * React Native app. No DOM or Node APIs here.
 */

/** Lower-case, strip accents and Persian diacritics, unify Arabic/Persian letters. */
export function normalize(text) {
  return String(text == null ? "" : text)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
    .replace(/[\u064a\u0649]/g, "\u06cc")
    .replace(/\u0643/g, "\u06a9")
    .replace(/[\u0623\u0625\u0622]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/[\u200c\u200d\u0640]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Text of a proverb that search looks through. */
export function searchText(p) {
  return normalize([
    p.fa, p.transliteration, p.literal, p.meaning, p.englishEquivalent,
    p.example && p.example.fa, p.example && p.example.en, p.source,
    (p.themes || []).join(" ")
  ].filter(Boolean).join(" "));
}

/**
 * Filter proverbs by free-text query and/or theme id.
 * Every word of the query must appear somewhere in the proverb.
 */
export function filterProverbs(list, options) {
  const opts = options || {};
  const words = normalize(opts.q).split(" ").filter(Boolean);
  const theme = opts.theme && opts.theme !== "all" ? String(opts.theme) : null;
  return list.filter(function (p) {
    if (theme && (p.themes || []).indexOf(theme) === -1) return false;
    if (!words.length) return true;
    const hay = searchText(p);
    return words.every(function (w) { return hay.indexOf(w) !== -1; });
  });
}

export function getProverb(list, id) {
  const key = String(id || "").toLowerCase();
  return list.find(function (p) { return p.id === key; }) || null;
}

/** Local calendar day as YYYY-MM-DD. */
export function isoDay(date) {
  const d = date || new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return y + "-" + m + "-" + day;
}

/** Small deterministic string hash (FNV-1a). */
export function hashString(str) {
  let h = 0x811c9dc5;
  const s = String(str);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** Seeded pseudo-random generator (mulberry32). */
export function seededRandom(seed) {
  let a = typeof seed === "number" ? seed >>> 0 : hashString(seed);
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Same proverb for everyone on the same calendar day. */
export function proverbOfTheDay(list, day) {
  if (!list.length) return null;
  const key = day || isoDay();
  return list[hashString("proverb-of-the-day:" + key) % list.length];
}

export function randomProverb(list, random) {
  if (!list.length) return null;
  const r = random || Math.random;
  return list[Math.floor(r() * list.length)];
}

/** Proverbs that share the most themes with the given one. */
export function relatedProverbs(list, proverb, limit) {
  const max = limit || 4;
  return list
    .filter(function (p) { return p.id !== proverb.id; })
    .map(function (p) {
      const shared = (p.themes || []).filter(function (t) { return (proverb.themes || []).indexOf(t) !== -1; }).length;
      return { p: p, shared: shared };
    })
    .filter(function (x) { return x.shared > 0; })
    .sort(function (a, b) { return b.shared - a.shared || a.p.id.localeCompare(b.p.id); })
    .slice(0, max)
    .map(function (x) { return x.p; });
}

/** Theme list with proverb counts. */
export function themeCounts(list, themes) {
  return themes.map(function (t) {
    return Object.assign({}, t, {
      count: list.filter(function (p) { return (p.themes || []).indexOf(t.id) !== -1; }).length
    });
  });
}

function shuffle(arr, random) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
  }
  return a;
}

export const QUIZ_MODES = {
  meaning: { label: "Guess the meaning", field: "meaning", prompt: "What does this proverb really mean?" },
  english: { label: "Match the English proverb", field: "englishEquivalent", prompt: "Which English proverb matches?" }
};

/**
 * Build a multiple-choice quiz.
 * mode: "meaning" (pick the real meaning) or "english" (pick the English equivalent).
 * Options are distinct strings; the correct one is at answerIndex.
 */
export function buildQuiz(list, options) {
  const opts = options || {};
  const count = Math.max(1, Math.min(opts.count || 10, list.length));
  const choices = Math.max(2, Math.min(opts.choices || 4, list.length));
  const mode = QUIZ_MODES[opts.mode] ? opts.mode : "meaning";
  const field = QUIZ_MODES[mode].field;
  const random = seededRandom(opts.seed == null ? String(Date.now()) : opts.seed);
  const picked = shuffle(list, random).slice(0, count);
  return picked.map(function (p) {
    const correct = p[field];
    const pool = shuffle(list.filter(function (x) { return x.id !== p.id; }), random);
    const wrong = [];
    for (const x of pool) {
      if (wrong.length >= choices - 1) break;
      if (x[field] !== correct && wrong.indexOf(x[field]) === -1) wrong.push(x[field]);
    }
    const optionsList = shuffle([correct].concat(wrong), random);
    return {
      id: p.id,
      mode: mode,
      fa: p.fa,
      transliteration: p.transliteration,
      literal: p.literal,
      prompt: QUIZ_MODES[mode].prompt,
      options: optionsList,
      answerIndex: optionsList.indexOf(correct),
      explanation: p.meaning,
      englishEquivalent: p.englishEquivalent
    };
  });
}

/** Validate the dataset shape. Returns a list of problems (empty = valid). */
export function validateDataset(data) {
  const problems = [];
  const list = Array.isArray(data) ? data : data && data.proverbs;
  if (!Array.isArray(list)) return ["dataset must be an array or { proverbs: [...] }"];
  const seen = new Set();
  const required = ["id", "fa", "transliteration", "literal", "meaning", "englishEquivalent", "source"];
  list.forEach(function (p, i) {
    required.forEach(function (k) {
      if (typeof p[k] !== "string" || !p[k].trim()) problems.push("item " + i + " missing " + k);
    });
    if (seen.has(p.id)) problems.push("duplicate id " + p.id);
    seen.add(p.id);
    if (!Array.isArray(p.themes) || !p.themes.length) problems.push(p.id + " has no themes");
    if (!/[\u0600-\u06ff]/.test(p.fa || "")) problems.push(p.id + " fa is not Persian script");
  });
  return problems;
}
