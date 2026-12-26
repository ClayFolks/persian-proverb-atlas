// Made by Farbod Yekta.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as R from "../web/js/reference.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = JSON.parse(readFileSync(path.join(root, "data/proverbs.json"), "utf8"));
const list = data.proverbs || data;

test("register classification separates literary verse from folk sayings", () => {
  const literary = list.filter((p) => R.registerOf(p) === "literary");
  assert.ok(literary.length >= 10);
  assert.ok(literary.every((p) => /saadi|hafez|ferdowsi|nezami|verse/i.test(p.source)));
  assert.equal(R.registerOf({ source: "Folk saying" }), "colloquial");
});

test("search works in Persian, transliteration and English", () => {
  assert.ok(R.filterReference(list, { q: "قطره" }).some((p) => p.id === "ghatre-ghatre"));
  assert.ok(R.filterReference(list, { q: "ghatre" }).some((p) => p.id === "ghatre-ghatre"));
  assert.ok(R.filterReference(list, { q: "sea" }).length >= 1);
  // Arabic yeh/kaf variants normalize to Persian letters
  assert.ok(R.filterReference(list, { q: "قطره قطره" }).length >= 1);
  assert.equal(R.filterReference(list, { q: "zzzzqqq" }).length, 0);
});

test("theme, register and source filters combine", () => {
  const lit = R.filterReference(list, { register: "literary" });
  assert.ok(lit.every((p) => R.registerOf(p) === "literary"));
  const saadi = R.filterReference(list, { source: "Saadi" });
  assert.ok(saadi.length >= 3 && saadi.every((p) => /saadi/i.test(p.source)));
  const themed = R.filterReference(list, { theme: "patience" });
  assert.ok(themed.length >= 1 && themed.every((p) => p.themes.includes("patience")));
});

test("sorting", () => {
  const sorted = R.sortProverbs(list, "alpha-en");
  const keys = sorted.map((p) => p.transliteration);
  assert.deepEqual(keys, keys.slice().sort((a, b) => a.localeCompare(b)));
});

test("collections add, dedupe and remove", () => {
  let c = { Bookmarks: [] };
  c = R.addToCollection(c, "Bookmarks", "a");
  c = R.addToCollection(c, "Bookmarks", "a");
  c = R.addToCollection(c, "Study", "b");
  assert.deepEqual(c.Bookmarks, ["a"]);
  assert.ok(R.isBookmarked(c, "b"));
  c = R.removeFromCollection(c, "Bookmarks", "a");
  assert.ok(!R.isBookmarked(c, "a"));
});

test("Leitner flashcard scheduling", () => {
  const today = "2026-12-26";
  let c = R.newFlashcard("x", today);
  c = R.reviewFlashcard(c, true, today);
  assert.equal(c.box, 2);
  assert.equal(c.due, "2026-12-28");
  c = R.reviewFlashcard(c, false, today);
  assert.equal(c.box, 1);
  assert.equal(c.due, today);
  assert.equal(R.dueFlashcards({ x: c }, today).length, 1);
});

test("exports include Persian text and ClayFolks copyright only", () => {
  const csv = R.exportCsv(list.slice(0, 3));
  assert.ok(csv.includes(list[0].fa));
  assert.equal(csv.trim().split("\n").length, 4);
  const md = R.exportMarkdown(list.slice(0, 2));
  assert.ok(md.includes(list[1].fa));
  assert.ok(md.includes("Copyright (c) 2026 ClayFolks"));
  const json = JSON.parse(R.exportJson(list.slice(0, 2)));
  assert.equal(json.length, 2);
  assert.ok(json[0].persian);
});

test("content keeps religious references out and attribution stays hidden", () => {
  const banned = /اسلام|مسلمان|خدا|الله|قرآن|مسجد|نماز|رمضان|پیامبر|\b(islam|muslim|allah|god|quran|mosque|ramadan|prophet)\b/i;
  for (const p of list) assert.ok(!banned.test(JSON.stringify(p)), p.id + " contains religious content");
  const visible = readFileSync(path.join(root, "web/index.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  assert.ok(!/Farbod|Yekta/.test(visible));
  assert.ok(visible.includes("Copyright (c) 2026 ClayFolks"));
  for (const f of ["README.md", "LICENSE", "package.json"]) {
    assert.ok(!/Farbod|Yekta/.test(readFileSync(path.join(root, f), "utf8")), f);
  }
});
