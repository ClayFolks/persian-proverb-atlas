// Made by Farbod Yekta.
// Generates data/proverbs.json and data/themes.json from ./proverbs-src.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROWS, THEMES } from "./proverbs-src.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(path.join(root, "data"), { recursive: true });

const proverbs = ROWS.map(function (r) {
  return {
    id: r[0],
    fa: r[1],
    transliteration: r[2],
    literal: r[3],
    meaning: r[4],
    englishEquivalent: r[5],
    example: { fa: r[6], en: r[7] },
    themes: r[8],
    source: r[9],
    note: r[10]
  };
});

const dataset = {
  title: "Persian Proverb Atlas",
  language: "fa",
  count: proverbs.length,
  fields: {
    id: "Stable slug used in URLs and API paths",
    fa: "The proverb in Persian script (right to left)",
    transliteration: "Latin transliteration for readers who don't read Persian",
    literal: "Word-for-word English translation",
    meaning: "The real, idiomatic meaning",
    englishEquivalent: "Closest English proverb or idiom",
    example: "Usage example in Persian and English",
    themes: "Theme ids (see themes.json)",
    source: "Where the saying comes from: folk tradition or a classical poet",
    note: "Cultural or literary note"
  },
  proverbs: proverbs
};

writeFileSync(path.join(root, "data/proverbs.json"), JSON.stringify(dataset, null, 2) + "\n");
writeFileSync(path.join(root, "data/themes.json"), JSON.stringify({ count: THEMES.length, themes: THEMES }, null, 2) + "\n");
console.log("wrote", proverbs.length, "proverbs and", THEMES.length, "themes");
