const GENDER_TO_ARTICLE = { masculine: 'der', feminine: 'die', neutral: 'das' };

export function parseWoerterPage(html, wordType) {
  const doc = new DOMParser().parseFromString(html, 'text/html');

  if (doc.title.toLowerCase().includes('page not found') || doc.title.includes('404')) {
    return null;
  }

  if (!wordType) {
    wordType = detectWordType(doc);
    if (!wordType) return null;
  }

  // Main word content block — consistent id across all word types
  const main = doc.getElementById('wStckKrz');

  const forms = parseForms(main, wordType);
  const article = wordType === 'noun' ? extractArticle(doc) : null;
  const translation = extractTranslation(main, doc);
  const denotation = extractDenotation(main);
  const synonyms = extractSynonyms(doc);
  const { german: example, english: exampleEn } = extractExample(main, doc);

  return { wordType, forms, article, translation, denotation, synonyms, example, exampleEn };
}

// ── Word type detection (search result pages) ────────────────────────────────

function detectWordType(doc) {
  const h1 = doc.querySelector('h1')?.textContent?.toLowerCase() || '';
  if (h1.includes('verb')) return 'verb';
  if (h1.includes('noun')) return 'noun';
  if (h1.includes('adjective')) return 'adjective';
  if (doc.querySelector('a[href*="/verbs/"]')) return 'verb';
  if (doc.querySelector('a[href*="/nouns/"]')) return 'noun';
  if (doc.querySelector('a[href*="/adjectives/"]')) return 'adjective';
  return null;
}

// ── Forms ────────────────────────────────────────────────────────────────────

function parseForms(main, wordType) {
  // The forms summary paragraph: p.r1Zeile that does NOT have class rInf (that's the denotation para)
  // and does NOT have class rNt (that's the example para)
  const formsP = main?.querySelector('p.r1Zeile:not(.rInf):not(.rNt)');
  if (!formsP) return {};

  const raw = formsP.textContent.trim();
  // Split on the middle-dot separator, trim each part
  const parts = raw.split('·').map(s => s.trim());

  if (wordType === 'verb') {
    // "kauft · kaufte · hat gekauft"
    return {
      present: parts[0] || '',
      past: parts[1] || '',
      perfect: parts.slice(2).join(' ').trim() || '',
    };
  }

  if (wordType === 'noun') {
    // "Hauses · Häuser"
    return {
      genitiv: parts[0] || '',
      plural: parts[1] || '',
    };
  }

  if (wordType === 'adjective') {
    // "schön · schöner · am schönsten"
    return {
      positiv: parts[0] || '',
      komparativ: parts[1] || '',
      superlativ: parts[2] || '',
    };
  }

  return {};
}

// ── Article (nouns) ───────────────────────────────────────────────────────────

function extractArticle(doc) {
  // The gender ("masculine"/"feminine"/"neutral") appears in a <span> in the word metadata block
  const spans = [...doc.querySelectorAll('span')];
  const genderSpan = spans.find(s => GENDER_TO_ARTICLE[s.textContent.trim()]);
  if (genderSpan) return GENDER_TO_ARTICLE[genderSpan.textContent.trim()];

  // Fallback: look for an explicit article text node near the word heading
  const main = doc.getElementById('wStckKrz');
  const text = main?.textContent || '';
  const m = text.match(/,\s*(der|die|das)\b/);
  return m ? m[1] : null;
}

// ── Translation ───────────────────────────────────────────────────────────────

function extractTranslation(main, doc) {
  // English translation lives in dd[lang="en"] inside the "Translations" section.
  const section = findSectionByH2(doc, 'Translation');
  if (section) {
    const ddEn = section.querySelector('dd[lang="en"]');
    if (ddEn) {
      const span = ddEn.querySelector('span:not(.wLng)');
      if (span) return span.textContent.trim();
    }
  }
  // Fallback: legacy page format with img[alt="English"] in a p inside the main block.
  const img = main?.querySelector('p:not(.rNt) img[alt="English"]');
  return img ? (img.nextSibling?.textContent?.trim() || '') : '';
}

// ── Denotation ────────────────────────────────────────────────────────────────

function extractDenotation(main) {
  // Denotation is wrapped in <i> inside p.rInf paragraphs (phonetics / definition area).
  // We want the first <i> with substantial content (skip any short italic spans).
  const candidates = [...(main?.querySelectorAll('p.rInf i') || [])];
  const el = candidates.find(i => i.textContent.trim().length > 20);
  return el ? cleanText(el.textContent) : '';
}

// ── Synonyms ──────────────────────────────────────────────────────────────────

function extractSynonyms(doc) {
  const section = findSectionByH2(doc, 'Synonym');
  if (!section) return [];
  return [...section.querySelectorAll('a')]
    .map(a => a.textContent.trim())
    .filter(t => t && t.length < 30 && /^[a-zA-ZäöüÄÖÜß\s-]+$/.test(t))
    .slice(0, 6);
}

// ── Example ───────────────────────────────────────────────────────────────────

function extractExample(main, doc) {
  // Try the example paragraph in the main block first (p.rNt inside #wStckKrz)
  let exP = main?.querySelector('p.rNt');

  // Fallback: first example in the "Example sentences" section
  if (!exP) {
    const section = findSectionByH2(doc, 'Example');
    exP = section ? [...section.querySelectorAll('p')].find(p => p.textContent.includes('»')) : null;
  }

  if (!exP) return { german: '', english: '' };

  const enImg = exP.querySelector('img[alt="English"]');
  if (enImg) {
    const english = (enImg.nextSibling?.textContent || '').replace(/^\s/, '').trim();
    const fullText = exP.textContent;
    let german = fullText;
    if (english) {
      const idx = fullText.lastIndexOf(english);
      if (idx > 0) german = fullText.substring(0, idx);
    }
    german = german.replace(/^[»\s]+/, '').replace(/\s+/g, ' ').trim();
    return { german, english };
  }

  // No English img — collect text only up to the first img to strip other-language translations.
  let german = '';
  for (const node of exP.childNodes) {
    if (node.nodeName === 'IMG') break;
    german += node.textContent;
  }
  german = german.replace(/^[»\s]+/, '').replace(/\s+/g, ' ').trim();
  return { german, english: '' };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function findSectionByH2(doc, h2Text) {
  return [...doc.querySelectorAll('section')].find(s => {
    const h2 = s.querySelector('h2');
    return h2 && h2.textContent.includes(h2Text);
  });
}

function cleanText(text) {
  return text.replace(/\s+/g, ' ').trim();
}
