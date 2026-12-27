# Persian Proverb Atlas

**Bilingual Persian Proverb & Literary Reference Studio.** A reference workspace for Persian proverbs, classical verse and everyday idioms. Each entry presents the Persian text in Nastaliq or Naskh-style typography (right to left), a phonetic transliteration, a literal translation, the meaning, an idiomatic English equivalent, a usage example, and a cultural or historical usage note.

**Live app:** https://clayfolks.github.io/persian-proverb-atlas/

## Features

- **Reference view.** A browsable entry list beside a full reference entry with editorial Persian typography, transliteration, literal translation, meaning, English equivalent, example, usage note, source, and related entries. Switch between Nastaliq and Naskh rendering.
- **Search in Persian and English.** Search matches Persian script (Arabic yeh/kaf variants normalized), transliteration, literal translation, meaning, English equivalent and notes.
- **Filters.** Theme (12 themes), register (literary classical verse vs. colloquial folk sayings) and source (Saadi, Hafez, Ferdowsi, Nezami, folk sayings and tales); sorting by Persian alphabetical order, transliteration or source.
- **Reference index.** A compact table of every entry for scanning and comparison.
- **Collections.** Bookmark entries into named collections, with personal notes, stored in this browser's localStorage.
- **Flashcards.** Leitner five-box study cards in Persian → English or English → Persian direction, stored in localStorage.
- **Exports.** Markdown reference, CSV (UTF-8 with BOM for Excel), JSON, and a printable reference view for printing or saving as PDF.
- **Entry of the day**, dark and light themes, responsive desktop and mobile layout, keyboard shortcuts, installable offline PWA, and a static JSON REST API under web/api/.

The content focuses on secular classical Persian wisdom, poetry, everyday idioms and cultural heritage.

## Free vs. Pro

The app always opens on a free tier. A license key unlocks Pro.

**Free:** search, filters and the index across all 150 entries; complete reference entries for 16 entries; flashcards for the free entries.

**Pro:** complete reference entries for all 150 entries; bookmark collections and personal notes; full flashcard decks (literary verse, full atlas, collections); Markdown, CSV, JSON and printable exports.

- [$4.99 App Pro License](https://payhip.com/b/AWo5R)
- [Bundle 2](https://payhip.com/b/SZ2GI)
- [$29.99 ClayFolks All-Access Pass](https://payhip.com/b/DQT94)

To activate, click **Unlock Pro** and paste the license key from your Payhip download. Existing Persian Proverb Atlas, Bundle and All-Access keys keep working.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| 1 – 5 | Switch views |
| / | Focus search |
| J / K | Next / previous entry |
| B | Bookmark the current entry |
| Space | Reveal the flashcard |
| D | Toggle light / dark mode |
| ? | Show shortcuts |

## Languages and tech stack

- **Languages:** HTML5, CSS3, JavaScript (ES modules), JSON data, Node.js (REST API and tests)
- **Frontend:** semantic HTML, CSS custom properties, Vazirmatn and Noto Nastaliq Urdu web fonts for Persian typography, localStorage, service worker + web manifest (installable PWA)
- **Data:** data/proverbs.json (150 entries), data/themes.json, static JSON API files in web/api/
- **Backend:** Node.js REST API (api/server.js)
- **Mobile:** React Native (Expo) companion app in mobile/
- **Tests:** Node.js built-in test runner (node --test)
- **Hosting:** GitHub Pages from the gh-pages branch

## Run it

~~~bash
npm start        # web app and REST API on http://localhost:3000
npm test
~~~

Copyright (c) 2026 ClayFolks
