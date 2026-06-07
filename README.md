# Wörter

A Chrome extension (Manifest V3) for instant German word lookups. Select any
German word on any webpage, click the floating **W** icon, and get a card with
the word's grammatical forms, meaning, synonyms, an example sentence, and an
English translation. Data is scraped live from [woerter.net](https://www.woerter.net).

![Wörter demo — select a German word, click the W icon, read the card](assets/demo.gif)

## Features

- **Select-to-lookup** — highlight a German word and a small **W** trigger icon
  appears next to your selection.
- **Rich word card** rendered in an isolated Shadow DOM (won't clash with page styles):
  - **Grammatical forms** for the detected word type
  - **Denotation** (German meaning)
  - **Synonyms**
  - **Example sentence**
  - **English translation**
- **Type-aware layouts**:
  - **Verb** — `kauft · kaufte · hat gekauft`
  - **Noun** — colour-coded article `der/die/das …` + plural
  - **Adjective** — base form + comparative/superlative
- **No build step, no tracking, no extra permissions** — only requests
  `woerter.net`.

## Install (load unpacked)

1. Clone or download this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode** (top-right).
4. Click **Load unpacked** and select the repository folder.

After pulling changes, click the **↺** refresh icon on the extension's card in
`chrome://extensions`. No compilation is required — it runs as plain JavaScript.

## How it works

1. The content script detects a text selection (letters + umlauts only) and shows
   the trigger icon.
2. Clicking the icon sends a `lookup` message to the background service worker.
3. The service worker fetches three woerter.net URLs **in parallel** — the verb,
   noun, and adjective pages for the word.
4. Each response is parsed with `DOMParser`; a 404 page returns `null`, and the
   first non-null result wins.
5. The parsed data is sent back to the content script, which renders the final card.

## Project structure

```
woerter-extension/
├── manifest.json            MV3 manifest; host permission for woerter.net
├── background/
│   ├── service-worker.js    Fetches the 3 word-type URLs in parallel
│   └── parsers/woerter.js   Parses woerter.net HTML with DOMParser
├── content/                 Shadow-DOM card + selection handling
└── assets/icon.svg
```

## Disclaimer

This is an **unofficial**, personal/educational project. Word data is scraped from
**woerter.net** at lookup time; this project is not affiliated with or endorsed by
woerter.net. Please use it responsibly and respect their terms of service.

## License

[MIT](LICENSE) © 2026 Mykola Liushnenko
