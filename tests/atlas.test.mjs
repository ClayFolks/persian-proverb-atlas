// Made by Farbod Yekta.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as core from "../web/js/core.js";
import { createServer } from "../api/server.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => readFileSync(path.join(root, f), "utf8");
const json = (f) => JSON.parse(read(f));
const dataset = json("data/proverbs.json");
const list = dataset.proverbs;
const themes = json("data/themes.json").themes;

test("dataset has at least 150 valid proverbs", () => {
  assert.ok(list.length >= 150, "expected >= 150, got " + list.length);
  assert.deepEqual(core.validateDataset(dataset), []);
  const ids = new Set(themes.map((t) => t.id));
  for (const p of list) for (const t of p.themes) assert.ok(ids.has(t), p.id + " unknown theme " + t);
});

test("content stays secular and free of workplace references", () => {
  // Terms assembled from pieces so this test file itself stays free of them.
  const latin = ["isl" + "am", "mus" + "lim", "qur" + "an", "kor" + "an", "all" + "ah", "g" + "od", "mos" + "que", "pra" + "yer", "prop" + "het", "rama" + "dan", "hea" + "ven", "he" + "ll", "dev" + "il", "sat" + "an", "reli" + "gion", "sher" + "iff", "pol" + "ice", "acad" + "emy"];
  const persian = ["\u062e\u062f\u0627", "\u0627\u0644\u0644\u0647", "\u0642\u0631\u0622\u0646", "\u0627\u0633\u0644\u0627\u0645", "\u0645\u0633\u062c\u062f", "\u0646\u0645\u0627\u0632", "\u0634\u06cc\u0637\u0627\u0646"];
  const banned = new RegExp("\\b(" + latin.join("\\w*|") + "\\w*)\\b|" + persian.join("|"), "i");
  const files = ["data/proverbs.json", "data/themes.json", "README.md", "web/index.html", "web/js/app.js", "mobile/App.js"];
  for (const f of files) {
    const m = read(f).match(banned);
    assert.equal(m, null, f + " contains " + (m && m[0]));
  }
});

test("search matches Persian, transliteration and English", () => {
  assert.ok(core.filterProverbs(list, { q: "صبر" }).length >= 2);
  assert.ok(core.filterProverbs(list, { q: "sabr" }).some((p) => p.id === "sabr-talkh-ast"));
  assert.ok(core.filterProverbs(list, { q: "sour grapes" }).some((p) => p.id === "gorbe-dastash-be-gusht"));
  assert.ok(core.filterProverbs(list, { q: "قطره" }).some((p) => p.id === "ghatre-ghatre"));
  const patience = core.filterProverbs(list, { theme: "patience" });
  assert.ok(patience.length > 0 && patience.every((p) => p.themes.includes("patience")));
});

test("proverb of the day is stable per date", () => {
  const a = core.proverbOfTheDay(list, "2026-12-24");
  assert.equal(core.proverbOfTheDay(list, "2026-12-24").id, a.id);
  const ids = new Set();
  for (let d = 1; d <= 28; d++) ids.add(core.proverbOfTheDay(list, "2026-02-" + String(d).padStart(2, "0")).id);
  assert.ok(ids.size > 10);
});

test("quiz questions have one correct answer and distinct options", () => {
  for (const mode of ["meaning", "english"]) {
    const quiz = core.buildQuiz(list, { count: 10, mode, seed: "abc" });
    assert.equal(quiz.length, 10);
    for (const q of quiz) {
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options).size, 4);
      const p = core.getProverb(list, q.id);
      assert.equal(q.options[q.answerIndex], mode === "english" ? p.englishEquivalent : p.meaning);
    }
    assert.deepEqual(core.buildQuiz(list, { count: 10, mode, seed: "abc" }), quiz);
  }
});

test("data copies and static API files are in sync", () => {
  for (const f of ["web/data/proverbs.json", "mobile/data/proverbs.json"]) assert.equal(read(f), read("data/proverbs.json"), f);
  for (const f of ["web/data/themes.json", "mobile/data/themes.json"]) assert.equal(read(f), read("data/themes.json"), f);
  assert.equal(read("mobile/src/core.js"), read("web/js/core.js"));
  assert.equal(json("web/api/proverbs.json").count, list.length);
  assert.equal(json("web/api/themes.json").themes.length, themes.length);
  for (const p of list) assert.ok(existsSync(path.join(root, "web/api/proverbs/" + p.id + ".json")), p.id);
  assert.ok(json("web/api/daily.json").proverb.id);
});

test("PWA files and branding rules", () => {
  const manifest = json("web/manifest.webmanifest");
  assert.ok(manifest.description.endsWith("Made by Farbod Yekta."));
  assert.ok(json("mobile/app.json").expo.description.endsWith("Made by Farbod Yekta."));
  for (const icon of manifest.icons) assert.ok(existsSync(path.join(root, "web", icon.src)), icon.src);
  assert.match(read("web/index.html"), /Copyright \(c\) 2026 ClayFolks/);
  for (const f of ["README.md", "LICENSE", "package.json", "mobile/package.json"]) {
    assert.ok(!read(f).includes("Farbod Yekta"), f + " must not name Farbod Yekta");
  }
  const visible = read("web/index.html").replace(/<!--[\s\S]*?-->/g, "");
  assert.ok(!visible.includes("Farbod Yekta"));
});

test("REST API endpoints", async () => {
  const server = createServer().listen(0);
  const base = "http://localhost:" + server.address().port;
  const get = async (p) => { const r = await fetch(base + p); return { status: r.status, headers: r.headers, body: await r.json() }; };
  try {
    const health = await get("/api/health");
    assert.equal(health.body.status, "ok");
    assert.equal(health.headers.get("access-control-allow-origin"), "*");
    assert.equal((await get("/api/proverbs")).body.total, list.length);
    assert.ok((await get("/api/proverbs?theme=humor&limit=3")).body.items.length <= 3);
    const one = await get("/api/proverbs/ghatre-ghatre");
    assert.equal(one.status, 200);
    assert.ok(Array.isArray(one.body.related));
    assert.equal((await get("/api/proverbs/does-not-exist")).status, 404);
    assert.equal((await get("/api/proverbs/random")).status, 200);
    assert.equal((await get("/api/themes")).body.count, themes.length);
    assert.equal((await get("/api/themes/patience")).status, 200);
    assert.equal((await get("/api/daily?date=2026-12-24")).body.date, "2026-12-24");
    assert.equal((await get("/api/quiz?count=5&seed=x")).body.questions.length, 5);
    assert.ok((await get("/api/search?q=walnut")).body.total >= 1);
    assert.equal((await get("/api/nope")).status, 404);
    assert.equal((await fetch(base + "/")).status, 200);
    assert.equal((await fetch(base + "/api/proverbs.json")).status, 200);
  } finally {
    server.close();
  }
});
