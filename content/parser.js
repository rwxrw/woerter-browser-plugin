/* global WoerterParser */
window.WoerterParser = (() => {
  const GENDER_TO_ARTICLE = { masculine: 'der', feminine: 'die', neutral: 'das' };

  function parse(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');

    if (doc.title.toLowerCase().includes('page not found') || doc.title.includes('404')) {
      return null;
    }

    const wordType = detectWordType(doc);
    if (!wordType) return null;

    const main = doc.getElementById('wStckKrz');

    const forms = parseForms(main, wordType);
    const article = wordType === 'noun' ? extractArticle(doc) : null;
    const translation = extractTranslation(doc);
    const denotation = extractDenotation(main);
    const synonyms = extractSynonyms(doc);
    const { german: example, english: exampleEn } = extractExample(main, doc);

    return { wordType, forms, article, translation, denotation, synonyms, example, exampleEn };
  }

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

  function parseForms(main, wordType) {
    const formsP = main?.querySelector('p.r1Zeile:not(.rInf):not(.rNt)');
    if (!formsP) return {};
    const parts = formsP.textContent.trim().split('·').map(s => s.trim());

    if (wordType === 'verb') {
      return { present: parts[0] || '', past: parts[1] || '', perfect: parts.slice(2).join(' ').trim() || '' };
    }
    if (wordType === 'noun') {
      return { genitiv: parts[0] || '', plural: parts[1] || '' };
    }
    if (wordType === 'adjective') {
      return { positiv: parts[0] || '', komparativ: parts[1] || '', superlativ: parts[2] || '' };
    }
    return {};
  }

  function extractArticle(doc) {
    const spans = [...doc.querySelectorAll('span')];
    const genderSpan = spans.find(s => GENDER_TO_ARTICLE[s.textContent.trim()]);
    if (genderSpan) return GENDER_TO_ARTICLE[genderSpan.textContent.trim()];
    const main = doc.getElementById('wStckKrz');
    const m = (main?.textContent || '').match(/,\s*(der|die|das)\b/);
    return m ? m[1] : null;
  }

  function extractTranslation(doc) {
    const section = findSectionByH2(doc, 'Translation');
    if (section) {
      const ddEn = section.querySelector('dd[lang="en"]');
      if (ddEn) {
        const span = ddEn.querySelector('span:not(.wLng)');
        if (span) return span.textContent.trim();
      }
    }
    return '';
  }

  function extractDenotation(main) {
    const candidates = [...(main?.querySelectorAll('p.rInf i') || [])];
    const el = candidates.find(i => i.textContent.trim().length > 20);
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
  }

  function extractSynonyms(doc) {
    const section = findSectionByH2(doc, 'Synonym');
    if (!section) return [];
    return [...section.querySelectorAll('a')]
      .map(a => a.textContent.trim())
      .filter(t => t && t.length < 30 && /^[a-zA-ZäöüÄÖÜß\s-]+$/.test(t))
      .slice(0, 6);
  }

  function extractExample(main, doc) {
    let exP = main?.querySelector('p.rNt');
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

    // No English — collect text nodes up to the first img (strips other-language translations)
    let german = '';
    for (const node of exP.childNodes) {
      if (node.nodeName === 'IMG') break;
      german += node.textContent;
    }
    german = german.replace(/^[»\s]+/, '').replace(/\s+/g, ' ').trim();
    return { german, english: '' };
  }

  function findSectionByH2(doc, h2Text) {
    return [...doc.querySelectorAll('section')].find(s => {
      const h2 = s.querySelector('h2');
      return h2 && h2.textContent.includes(h2Text);
    });
  }

  return { parse };
})();
