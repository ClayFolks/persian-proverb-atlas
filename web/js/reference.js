// Made by Farbod Yekta.
// Persian Proverb & Literary Reference Studio: reference logic (search, register, collections, flashcards, exports).
import { normalize } from "./core.js";

export const FREE_COUNT = 16;

const LITERARY = /saadi|hafez|ferdowsi|nezami|classical verse|rumi|shahnameh|bustan|golestan/i;

/** Register: literary (classical verse) or colloquial (folk sayings). */
export function registerOf(p) {
  if (p.register) return p.register;
  return LITERARY.test(p.source || "") ? "literary" : "colloquial";
}

export function registerLabel(r) {
  return r === "literary" ? "Literary" : "Colloquial";
}

export function filterReference(list, opts = {}) {
  const words = normalize(opts.q || "").split(" ").filter(Boolean);
  const translitWords = String(opts.q || "").toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter((p) => {
    if (opts.theme && opts.theme !== "all" && !(p.themes || []).includes(opts.theme)) return false;
    if (opts.register && opts.register !== "all" && registerOf(p) !== opts.register) return false;
    if (opts.source && opts.source !== "all" && sourceGroup(p) !== opts.source) return false;
    if (opts.ids && !opts.ids.has(p.id)) return false;
    if (!words.length) return true;
    const hay = normalize([p.fa, p.transliteration, p.literal, p.meaning, p.englishEquivalent, p.example && p.example.fa, p.example && p.example.en, p.note, p.source].filter(Boolean).join(" "));
    const rawHay = String(p.transliteration || "").toLowerCase();
    return words.every((w, i) => hay.includes(w) || rawHay.includes(translitWords[i] || w));
  });
}

export function sourceGroup(p) {
  const s = p.source || "";
  if (/saadi/i.test(s)) return "Saadi";
  if (/hafez/i.test(s)) return "Hafez";
  if (/ferdowsi|shahnameh/i.test(s)) return "Ferdowsi";
  if (/nezami/i.test(s)) return "Nezami";
  if (/verse/i.test(s)) return "Classical verse";
  if (/tale/i.test(s)) return "Folk tale";
  return "Folk saying";
}

export function sortProverbs(list, mode) {
  const arr = list.slice();
  if (mode === "alpha-fa") arr.sort((a, b) => a.fa.localeCompare(b.fa, "fa"));
  else if (mode === "alpha-en") arr.sort((a, b) => a.transliteration.localeCompare(b.transliteration));
  else if (mode === "source") arr.sort((a, b) => sourceGroup(a).localeCompare(sourceGroup(b)) || a.transliteration.localeCompare(b.transliteration));
  return arr;
}

/* Collections: { name: [ids] } */
export function addToCollection(collections, name, id) {
  const c = Object.assign({}, collections || {});
  const key = String(name || "").trim() || "Bookmarks";
  const list = (c[key] || []).slice();
  if (!list.includes(id)) list.push(id);
  c[key] = list;
  return c;
}
export function removeFromCollection(collections, name, id) {
  const c = Object.assign({}, collections || {});
  c[name] = (c[name] || []).filter((x) => x !== id);
  return c;
}
export function isBookmarked(collections, id) {
  return Object.values(collections || {}).some((list) => list.includes(id));
}

/* Flashcards with a light Leitner schedule: box 1..5 */
export function newFlashcard(id, today) {
  return { id, box: 1, due: today, seen: 0, correct: 0 };
}
export function addDaysIso(day, n) {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const LEITNER_DAYS = { 1: 1, 2: 2, 3: 4, 4: 8, 5: 16 };
export function reviewFlashcard(card, knew, today) {
  const c = Object.assign({}, card);
  c.seen = (c.seen || 0) + 1;
  if (knew) { c.correct = (c.correct || 0) + 1; c.box = Math.min(5, (c.box || 1) + 1); }
  else c.box = 1;
  c.due = addDaysIso(today, knew ? LEITNER_DAYS[c.box] : 0);
  return c;
}
export function dueFlashcards(cards, today) {
  return Object.values(cards || {}).filter((c) => !c.due || c.due <= today);
}

/* Exports */
function csvCell(v) {
  const s = String(v == null ? "" : v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
export function exportCsv(list) {
  const cols = ["id", "persian", "transliteration", "literal", "meaning", "englishEquivalent", "register", "source", "themes", "note"];
  const rows = ["\ufeff" + cols.join(",")];
  for (const p of list) {
    const rec = { id: p.id, persian: p.fa, transliteration: p.transliteration, literal: p.literal, meaning: p.meaning, englishEquivalent: p.englishEquivalent,
      register: registerLabel(registerOf(p)), source: p.source, themes: (p.themes || []).join("; "), note: p.note || "" };
    rows.push(cols.map((c) => csvCell(rec[c])).join(","));
  }
  return rows.join("\n") + "\n";
}
export function exportMarkdown(list, title) {
  const lines = ["# " + (title || "Persian Proverb & Literary Reference"), "", list.length + " entries.", ""];
  list.forEach((p, i) => {
    lines.push("## " + (i + 1) + ". " + p.fa, "");
    lines.push("- **Transliteration:** " + p.transliteration);
    lines.push("- **Literal translation:** " + p.literal);
    lines.push("- **Meaning:** " + p.meaning);
    lines.push("- **English equivalent:** " + p.englishEquivalent);
    lines.push("- **Register:** " + registerLabel(registerOf(p)) + " · **Source:** " + (p.source || "—"));
    if (p.example) lines.push("- **Example:** " + p.example.fa + " — " + p.example.en);
    if (p.note) lines.push("- **Usage note:** " + p.note);
    lines.push("");
  });
  lines.push("---", "", "Copyright (c) 2026 ClayFolks", "");
  return lines.join("\n");
}
export function exportJson(list) {
  return JSON.stringify(list.map((p) => ({ id: p.id, persian: p.fa, transliteration: p.transliteration, literal: p.literal, meaning: p.meaning,
    englishEquivalent: p.englishEquivalent, register: registerOf(p), source: p.source, themes: p.themes, example: p.example, note: p.note })), null, 2) + "\n";
}
