// Made by Farbod Yekta.
/**
 * Persian Proverb Atlas REST API (Node built-in http, zero dependencies).
 *
 *   GET /api/health              service status and proverb count
 *   GET /api/proverbs            all proverbs; ?q= ?theme= ?limit= ?offset=
 *   GET /api/proverbs/random     one random proverb; optional ?theme=
 *   GET /api/proverbs/:id        one proverb with related ids (404 if unknown)
 *   GET /api/themes              themes with Persian names and proverb counts
 *   GET /api/themes/:id          one theme and its proverbs
 *   GET /api/daily               proverb of the day; optional ?date=YYYY-MM-DD
 *   GET /api/quiz                multiple-choice quiz; ?count= ?mode=meaning|english ?seed=
 *   GET /api/search?q=           search across Persian, transliteration, meanings
 *
 * Also serves the static web app from ../web, including the static JSON
 * endpoints under web/api/*.json that GitHub Pages serves directly.
 */
import http from "node:http";
import { readFileSync, existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import * as core from "../web/js/core.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

export function loadData(dir) {
  const base = dir || path.join(root, "data");
  const dataset = JSON.parse(readFileSync(path.join(base, "proverbs.json"), "utf8"));
  const themes = JSON.parse(readFileSync(path.join(base, "themes.json"), "utf8"));
  return { proverbs: dataset.proverbs, themes: themes.themes };
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
};

function sendJSON(res, status, body) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET, OPTIONS",
    "access-control-allow-headers": "content-type",
    "cache-control": "no-store",
  });
  res.end(JSON.stringify(body, null, 2));
}

function serveStatic(req, res, pathname) {
  const webRoot = path.join(root, "web");
  let rel = decodeURIComponent(pathname);
  if (rel === "/") rel = "/index.html";
  if (rel.endsWith("/")) rel += "index.html";
  const file = path.normalize(path.join(webRoot, rel));
  if (!file.startsWith(webRoot) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }
  res.writeHead(200, { "content-type": MIME[path.extname(file)] || "application/octet-stream" });
  res.end(readFileSync(file));
}

function toInt(value, fallback, min, max) {
  const n = Number.parseInt(value, 10);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function withRelated(list, p) {
  return Object.assign({}, p, { related: core.relatedProverbs(list, p, 4).map((x) => x.id) });
}

export function createServer(options) {
  const opts = options || {};
  const data = opts.data || loadData();
  const list = data.proverbs;
  const themes = data.themes;

  return http.createServer((req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      const p = url.pathname.replace(/\/+$/, "") || "/";
      const q = url.searchParams;

      if (req.method === "OPTIONS") {
        res.writeHead(204, {
          "access-control-allow-origin": "*",
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "content-type",
        });
        res.end();
        return;
      }

      // Static JSON endpoints (web/api/*.json) are served as files, same as on GitHub Pages.
      if (p.startsWith("/api/") && p.endsWith(".json") && (req.method === "GET" || req.method === "HEAD")) {
        serveStatic(req, res, p);
        return;
      }

      if (p.startsWith("/api")) {
        if (req.method !== "GET" && req.method !== "HEAD") {
          return sendJSON(res, 405, { error: "method_not_allowed", message: "Only GET is supported" });
        }

        if (p === "/api" || p === "/api/health") {
          return sendJSON(res, 200, {
            status: "ok",
            service: "persian-proverb-atlas",
            version: "1.0.0",
            proverbs: list.length,
            themes: themes.length,
            endpoints: ["/api/proverbs", "/api/proverbs/random", "/api/proverbs/:id", "/api/themes", "/api/themes/:id", "/api/daily", "/api/quiz", "/api/search"],
          });
        }

        if (p === "/api/proverbs") {
          const filtered = core.filterProverbs(list, { q: q.get("q"), theme: q.get("theme") });
          const limit = toInt(q.get("limit"), 100, 1, 1000);
          const offset = toInt(q.get("offset"), 0, 0, 100000);
          return sendJSON(res, 200, {
            total: filtered.length,
            limit,
            offset,
            query: { q: q.get("q") || "", theme: q.get("theme") || "all" },
            items: filtered.slice(offset, offset + limit),
          });
        }

        if (p === "/api/proverbs/random") {
          const pool = core.filterProverbs(list, { theme: q.get("theme") });
          const pick = core.randomProverb(pool);
          if (!pick) return sendJSON(res, 404, { error: "not_found", message: "No proverbs for that theme" });
          return sendJSON(res, 200, pick);
        }

        const one = p.match(/^\/api\/proverbs\/([^/]+)$/);
        if (one) {
          const found = core.getProverb(list, decodeURIComponent(one[1]));
          if (!found) return sendJSON(res, 404, { error: "not_found", message: "No proverb with id " + one[1] });
          return sendJSON(res, 200, withRelated(list, found));
        }

        if (p === "/api/themes") {
          return sendJSON(res, 200, { count: themes.length, themes: core.themeCounts(list, themes) });
        }

        const theme = p.match(/^\/api\/themes\/([^/]+)$/);
        if (theme) {
          const id = decodeURIComponent(theme[1]).toLowerCase();
          const t = themes.find((x) => x.id === id);
          if (!t) return sendJSON(res, 404, { error: "not_found", message: "No theme " + id });
          const items = core.filterProverbs(list, { theme: id });
          return sendJSON(res, 200, Object.assign({}, t, { count: items.length, items }));
        }

        if (p === "/api/daily") {
          const d = q.get("date");
          const day = d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : core.isoDay(new Date());
          return sendJSON(res, 200, { date: day, proverb: core.proverbOfTheDay(list, day) });
        }

        if (p === "/api/quiz") {
          const count = toInt(q.get("count"), 10, 1, 50);
          const mode = q.get("mode") === "english" ? "english" : "meaning";
          const seed = q.get("seed") != null ? String(q.get("seed")) : String(Date.now());
          return sendJSON(res, 200, { seed, mode, questions: core.buildQuiz(list, { count, mode, seed }) });
        }

        if (p === "/api/search") {
          const term = q.get("q") || "";
          const items = core.filterProverbs(list, { q: term, theme: q.get("theme") });
          return sendJSON(res, 200, { q: term, total: items.length, items });
        }

        return sendJSON(res, 404, { error: "not_found", message: "Unknown endpoint" });
      }

      if (req.method !== "GET" && req.method !== "HEAD") {
        res.writeHead(405, { "content-type": "text/plain; charset=utf-8" });
        res.end("Method not allowed");
        return;
      }
      serveStatic(req, res, p);
    } catch (err) {
      sendJSON(res, 500, { error: "server_error", message: String(err && err.message) });
    }
  });
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const port = Number(process.env.PORT) || 3000;
  createServer().listen(port, () => {
    console.log("Persian Proverb Atlas running at http://localhost:" + port);
    console.log("REST API: http://localhost:" + port + "/api/proverbs");
  });
}
