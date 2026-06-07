# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

**Wörter** — a Chrome browser extension (Manifest V3). Select any German word on any webpage, click the floating "W" icon, and see a card with grammatical forms, denotation, synonyms, an example sentence, and an English translation. Data is scraped from **woerter.net**.

## Loading the extension

1. Go to `chrome://extensions`
2. Enable **Developer mode**
3. Click **Load unpacked** → select this directory
4. After any change, click the **↺** refresh icon next to the extension on that page

No build step required — the extension runs as plain JS.

## Architecture

```
woerter-extension/
├── manifest.json                    MV3, host_permissions for woerter.net
├── background/
│   ├── service-worker.js            Receives lookup messages; fetches all 3 word-type URLs in parallel
│   └── parsers/
│       └── woerter.js               Parses woerter.net HTML with DOMParser
├── content/
│   ├── card.js          (loaded 1st) Shadow DOM card renderer; exposes window.WoerterCard
│   ├── selection-handler.js (2nd)   mouseup detection + trigger icon; exposes window.WoerterSelection
│   └── index.js         (loaded 3rd) Wires the two together; sends chrome.runtime.sendMessage
└── assets/
    └── icon.svg
```

### Data flow

1. User selects a word → `selection-handler.js` validates (letters + umlauts only) and shows the trigger icon anchored to the selection's bounding rect.
2. User clicks the icon → `index.js` calls `WoerterCard.showLoading()` and sends `{ type: "lookup", word }` to the service worker.
3. `service-worker.js` fetches three URLs in parallel:
   - `https://www.woerter.net/verbs/{word}.htm`
   - `https://www.woerter.net/nouns/{Word}.htm` (capital first letter)
   - `https://www.woerter.net/adjectives/{word}.htm`
4. `woerter.js` parses each response with `DOMParser`. A null return = 404 ("Page not found" in title). First non-null result wins.
5. Parsed data is returned to the content script → `WoerterCard.show()` renders the final card.

### Key woerter.net HTML selectors

| Data | Selector |
|---|---|
| Forms (all types) | `#wStckKrz p.r1Zeile:not(.rInf):not(.rNt)` — split text on `·` |
| English translation | `#wStckKrz p.rInf:not(.rNt) img[alt="English"]` → nextSibling text |
| Denotation (German) | `#wStckKrz p.rInf:not(.rNt) i` |
| Example sentence | `#wStckKrz p.rNt` or first `p` containing `»` in the Examples section |
| Synonyms | `<section>` whose `h2` contains "Synonym" → all `<a>` links |
| Noun gender | `<span>` with text "masculine" / "feminine" / "neutral" → map to der/die/das |

### Card layout by word type

- **Verb**: `header = kauft · kaufte · hat gekauft`
- **Noun**: `header = der/die/das [word]` (article colour-coded) + `Pl. Häuser`
- **Adjective**: `header = [word]` + `schöner · am schönsten`
- All types share the body: denotation → synonyms → example → translation

### Content script module pattern

Content scripts cannot use ES modules (`import`). Each file exposes a global on `window`:
- `card.js` → `window.WoerterCard`
- `selection-handler.js` → `window.WoerterSelection`

The service worker uses ES modules (`"type": "module"` in manifest).
