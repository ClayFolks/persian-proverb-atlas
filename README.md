# Persian Proverb Atlas

**Persian wisdom, word for word and meaning for meaning.** Persian Proverb Atlas is an interactive explorer of 65 well-known Persian proverbs and idioms (ضرب‌المثل‌های فارسی). Each entry shows the original Farsi in right-to-left script, a Latin transliteration, the vivid literal translation, the real idiomatic meaning, the closest English proverb, a usage example, and a cultural or literary note.

**Live Demo:** [https://clayfolks.github.io/persian-proverb-atlas/](https://clayfolks.github.io/persian-proverb-atlas/)

## Key Features

- **Proverb of the day:** a hero card chosen by date, so everyone sees the same proverb on the same day. Switch between the literal translation, the real meaning, and the English equivalent, or tap **Surprise me** for a random proverb. Copy or share in one click.
- **Instant search and theme filters:** search across Farsi, transliteration, literal meaning, real meaning, English equivalents, and examples. Filter by 12 themes: Wisdom, Patience, Effort, Friendship, Caution, Humility, Humor, Everyday Life, Honesty, Hope, Speech, and Appearances.
- **Literal vs. real meaning explorer:** cards place the literal image beside the idiomatic meaning and English equivalent. Open **Example & notes** for a Persian usage sentence, its English translation, and the source (folk tradition, Saadi, Hafez, Ferdowsi, Nezami).
- **Quiz / match mode:** 10 rounds in two modes, *Guess the meaning* and *Match the English proverb*, with score, streak, instant explanations, and a saved personal best.
- **Bookmarks:** save favorites in the browser (`localStorage`) and export them as JSON.
- **REST API explorer:** fetch and inspect the static JSON endpoints from inside the app, with status, timing, and response size.
- **Offline-ready PWA:** installable, with a service worker, and a parchment / dark-mode toggle.
- **React Native app:** an Expo companion in `mobile/` with Today, Explore, Quiz, and Saved tabs.

## Screenshots

| Proverb of the day | Explore |
| --- | --- |
| ![Proverb of the day](docs/screenshots/today.png) | ![Explore with search and theme filters](docs/screenshots/explore.png) |

| Quiz | Mobile viewport |
| --- | --- |
| ![Quiz mode](docs/screenshots/quiz.png) | <img src="docs/screenshots/mobile.png" alt="Mobile view" width="320"> |

## Stack & Project Structure

- `web/` — Zero-build HTML5, CSS3, and vanilla JavaScript (ES modules) PWA: `index.html`, `css/styles.css`, `js/app.js`, `js/core.js` (shared search, daily, quiz, and validation logic), `manifest.webmanifest`, `sw.js`, `icons/`, a `data/` copy of the JSON, and static REST endpoints in `api/`.
- `data/` — Canonical JSON: `proverbs.json` (65 proverbs) and `themes.json` (12 themes).
- `api/` — Lightweight Node.js RESTful API (`server.js`, built-in `http`, zero dependencies) that also serves `web/`.
- `mobile/` — React Native (Expo) app sharing the same JSON and core logic.
- `scripts/` — `sync-data.mjs` copies data and core logic into `web/` and `mobile/` and regenerates `web/api/`.
- `tests/` — Node built-in test runner checks for the dataset, search, quiz, REST API, static endpoints, and PWA files.

## REST API

All endpoints are read-only, return JSON, and send `Access-Control-Allow-Origin: *`.

| Method | Live endpoint (Node server) | Static JSON (GitHub Pages) | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | `api/index.json` | Service status and counts |
| GET | `/api/proverbs?q=&theme=&limit=&offset=` | `api/proverbs.json` | All proverbs, with search, theme filter, and paging |
| GET | `/api/proverbs/:id` | `api/proverbs/{id}.json` | One proverb plus related ids (404 if unknown) |
| GET | `/api/proverbs/random?theme=` | `api/random.json` | A random proverb |
| GET | `/api/themes` | `api/themes.json` | Themes with Persian names and proverb counts |
| GET | `/api/themes/:id` | `api/themes.json` | One theme and its proverbs |
| GET | `/api/daily?date=YYYY-MM-DD` | `api/daily.json` | Proverb of the day |
| GET | `/api/quiz?count=&mode=meaning|english&seed=` | — | Multiple-choice quiz |
| GET | `/api/search?q=` | `api/proverbs.json` | Search across all fields |

Static examples on GitHub Pages:

- [api/proverbs.json](https://clayfolks.github.io/persian-proverb-atlas/api/proverbs.json)
- [api/themes.json](https://clayfolks.github.io/persian-proverb-atlas/api/themes.json)
- [api/daily.json](https://clayfolks.github.io/persian-proverb-atlas/api/daily.json)
- [api/proverbs/ghatre-ghatre.json](https://clayfolks.github.io/persian-proverb-atlas/api/proverbs/ghatre-ghatre.json)

```bash
curl "http://localhost:3000/api/proverbs?theme=patience&limit=3"
curl "http://localhost:3000/api/proverbs/nushdaru-bad-az-marg-e-sohrab"
curl "http://localhost:3000/api/daily?date=2026-12-24"
```

## Running Locally

### Web app + REST API

```bash
npm start
# Open http://localhost:3000
```

### Static web app only (like GitHub Pages)

```bash
python3 -m http.server -d web 8080
```

### Tests

```bash
npm test
```

### Sync JSON data (after editing `data/`)

```bash
npm run sync
```

### React Native (Expo) mobile app

```bash
cd mobile
npm install
npm start
```

## Notes on the Data

Transliterations follow a simple scholarly style with macrons for long vowels (ā, ī, ū). English equivalents are the closest common sayings, and some proverbs have more than one fitting match. Sources name the classical poet when a saying is widely attributed to one; many are folk sayings passed down orally.

## Free vs. Pro

Persian Proverb Atlas is free for its core features (about 25% of the features). Pro unlocks the rest with a ClayFolks license key.

- [$4.99 Persian Proverb Atlas Pro License](https://payhip.com/b/AWo5R)
- [$24.99 ClayFolks Bundle 2 (10 New Apps)](https://payhip.com/b/SZ2GI)
- [$29.99 ClayFolks All-Access Pass](https://payhip.com/b/DQT94)

To activate, click **Unlock Pro** in the app and paste the license key from your Payhip download. The key is checked on your device, and Pro stays unlocked in that browser until you click **Clear / Lock**.

## License

MIT License — see [LICENSE](LICENSE) for details. Copyright (c) 2026 ClayFolks.
