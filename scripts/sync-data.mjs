// Made by Farbod Yekta.
// Copies the canonical JSON data and shared core logic into the web and mobile apps,
// and regenerates the static RESTful JSON endpoints in web/api/.
// Run after editing data/:  npm run sync
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { proverbOfTheDay, themeCounts, isoDay } from "../web/js/core.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => JSON.parse(readFileSync(path.join(root, f), "utf8"));
const write = (f, obj) => {
  const to = path.join(root, f);
  mkdirSync(path.dirname(to), { recursive: true });
  writeFileSync(to, JSON.stringify(obj, null, 2) + "\n");
  console.log("wrote " + f);
};

for (const dir of ["web/data", "mobile/data"]) {
  mkdirSync(path.join(root, dir), { recursive: true });
  for (const f of ["proverbs.json", "themes.json"]) {
    copyFileSync(path.join(root, "data", f), path.join(root, dir, f));
    console.log("synced data/" + f + " -> " + dir + "/" + f);
  }
}
mkdirSync(path.join(root, "mobile/src"), { recursive: true });
copyFileSync(path.join(root, "web/js/core.js"), path.join(root, "mobile/src/core.js"));
console.log("synced web/js/core.js -> mobile/src/core.js");

const dataset = read("data/proverbs.json");
const themes = read("data/themes.json");
const list = dataset.proverbs;
const day = isoDay(new Date());

write("web/api/index.json", {
  name: "Persian Proverb Atlas static API",
  description: "Read-only JSON endpoints served as static files, so the API works on GitHub Pages without a server.",
  count: list.length,
  endpoints: [
    { path: "api/proverbs.json", live: "GET /api/proverbs", description: "All proverbs" },
    { path: "api/themes.json", live: "GET /api/themes", description: "Themes with proverb counts" },
    { path: "api/daily.json", live: "GET /api/daily", description: "Proverb of the day (snapshot; the live API accepts ?date=YYYY-MM-DD)" },
    { path: "api/random.json", live: "GET /api/proverbs/random", description: "One proverb (fixed sample in the static snapshot)" },
    { path: "api/proverbs/{id}.json", live: "GET /api/proverbs/:id", description: "One proverb by id, e.g. api/proverbs/ghatre-ghatre.json" }
  ]
});
write("web/api/proverbs.json", { count: list.length, items: list });
write("web/api/themes.json", { count: themes.themes.length, themes: themeCounts(list, themes.themes) });
write("web/api/daily.json", { date: day, proverb: proverbOfTheDay(list, day), note: "Snapshot generated at build time. The app computes the proverb of the day from the full list, so it stays correct every day." });
write("web/api/random.json", { proverb: list[Math.floor(list.length / 3)], note: "Static sample. The live API returns a different random proverb on each request." });
for (const p of list) {
  write("web/api/proverbs/" + p.id + ".json", p);
}
