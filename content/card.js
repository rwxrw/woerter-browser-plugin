/* global WoerterCard */
window.WoerterCard = (() => {
  let host = null;

  // ── Styles ────────────────────────────────────────────────────────────────

  const CSS = `
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    .card {
      position: fixed;
      z-index: 2147483646;
      width: 320px;
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.22), 0 2px 8px rgba(0,0,0,0.12);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.45;
      overflow: hidden;
    }

    /* ── Header ── */
    .header {
      padding: 14px 14px 12px;
      background: #1e3a5f;
      color: #fff;
    }
    .header-row {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
    }
    .word {
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.3px;
    }
    .article { font-weight: 700; }
    .article-der { color: #60a5fa; }
    .article-die { color: #f87171; }
    .article-das { color: #4ade80; }
    .forms {
      font-size: 11.5px;
      opacity: 0.78;
      margin-top: 5px;
    }
    .close-btn {
      background: none;
      border: none;
      color: rgba(255,255,255,0.7);
      cursor: pointer;
      font-size: 17px;
      line-height: 1;
      padding: 0 0 0 8px;
      flex-shrink: 0;
    }
    .close-btn:hover { color: #fff; }

    /* ── Body ── */
    .body { padding: 12px 14px 14px; }

    .denotation {
      color: #374151;
      margin-bottom: 10px;
    }

    .label {
      font-size: 10px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.6px;
      color: #9ca3af;
      margin-bottom: 3px;
    }
    .synonyms {
      color: #4b5563;
      margin-bottom: 10px;
    }

    .example {
      background: #f8fafc;
      border-left: 3px solid #cbd5e1;
      padding: 7px 10px;
      border-radius: 0 6px 6px 0;
      margin-bottom: 12px;
    }
    .example-de { font-style: italic; color: #374151; }
    .example-en { color: #6b7280; margin-top: 3px; }

    .divider { height: 1px; background: #e5e7eb; margin: 8px 0; }

    .translation { color: #2563eb; font-weight: 500; }

    /* ── Source attribution ── */
    .source {
      padding: 7px 12px;
      border-top: 1px solid #eef2f7;
      text-align: right;
      font-size: 10px;
      color: #9ca3af;
    }
    .source a {
      color: #94a3b8;
      text-decoration: none;
    }
    .source a:hover { color: #2563eb; text-decoration: underline; }

    /* ── States ── */
    .loading, .error {
      padding: 20px 16px;
      text-align: center;
      color: #6b7280;
    }
    .error { color: #9ca3af; }
    .error strong { display: block; font-size: 15px; color: #374151; margin-bottom: 6px; }
  `;

  // ── Positioning ──────────────────────────────────────────────────────────

  function applyPosition(cardEl, triggerRect) {
    const W = 320, H = 420;
    const vw = window.innerWidth, vh = window.innerHeight;

    let top = triggerRect.bottom + 36;
    let left = triggerRect.left;

    if (top + H > vh - 8) top = Math.max(8, triggerRect.top - H - 8);
    if (left + W > vw - 8) left = vw - W - 8;
    if (left < 8) left = 8;

    cardEl.style.top = top + 'px';
    cardEl.style.left = left + 'px';
  }

  // ── DOM helpers ──────────────────────────────────────────────────────────

  function mount(cardEl) {
    remove();
    host = document.createElement('div');
    host.id = 'woerter-card-host';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = CSS;
    shadow.appendChild(style);
    shadow.appendChild(cardEl);
    document.body.appendChild(host);
  }

  function remove() {
    host?.remove();
    host = null;
  }

  // ── Public: showLoading ──────────────────────────────────────────────────

  function showLoading(word, triggerRect) {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `<div class="loading">Suche <em>${esc(word)}</em> …</div>`;
    applyPosition(card, triggerRect);
    mount(card);
  }

  // ── Public: show ─────────────────────────────────────────────────────────

  function show(data, word, triggerRect) {
    const card = document.createElement('div');
    card.className = 'card';

    if (data.error) {
      card.innerHTML = `
        <div class="header">
          <div class="header-row">
            <div class="word">${esc(word)}</div>
            <button class="close-btn" aria-label="Schließen">✕</button>
          </div>
        </div>
        <div class="error">
          <strong>Kein Eintrag gefunden</strong>
          Das Wort „${esc(word)}" wurde im Wörterbuch nicht gefunden.
        </div>`;
    } else {
      card.innerHTML = `
        <div class="header">
          <div class="header-row">
            <div>
              <div class="word">${buildWordTitle(data, word)}</div>
              <div class="forms">${buildForms(data)}</div>
            </div>
            <button class="close-btn" aria-label="Schließen">✕</button>
          </div>
        </div>
        <div class="body">${buildBody(data)}</div>
        ${buildSource(word)}`;
    }

    applyPosition(card, triggerRect);
    card.querySelector('.close-btn')?.addEventListener('click', remove);
    mount(card);
  }

  // ── Card content builders ────────────────────────────────────────────────

  function buildWordTitle({ wordType, article }, word) {
    if (wordType === 'noun' && article) {
      const cls = { der: 'article-der', die: 'article-die', das: 'article-das' }[article] || '';
      return `<span class="article ${cls}">${esc(article)}</span> ${esc(word)}`;
    }
    return esc(word);
  }

  function buildForms({ wordType, forms }) {
    if (!forms) return '';
    if (wordType === 'verb') {
      return `${esc(forms.present)} · ${esc(forms.past)} · ${esc(forms.perfect)}`;
    }
    if (wordType === 'noun') {
      return `Pl. ${esc(forms.plural || '—')}`;
    }
    if (wordType === 'adjective') {
      return `${esc(forms.komparativ)} · ${esc(forms.superlativ)}`;
    }
    return '';
  }

  function buildBody({ denotation, synonyms, example, exampleEn, translation }) {
    let html = '';

    if (denotation) {
      html += `<div class="denotation">${esc(denotation)}</div>`;
    }

    if (synonyms?.length) {
      html += `<div class="label">Synonyme</div>`;
      html += `<div class="synonyms">${synonyms.map(esc).join(', ')}</div>`;
    }

    if (example) {
      html += `<div class="example">
        <div class="example-de">» ${esc(example)}</div>
        ${exampleEn ? `<div class="example-en">${esc(exampleEn)}</div>` : ''}
      </div>`;
    }

    if (translation) {
      html += `<div class="divider"></div>`;
      html += `<div class="translation">${esc(translation)}</div>`;
    }

    return html;
  }

  function buildSource(word) {
    const url = `https://www.woerter.net/?w=${encodeURIComponent(String(word).toLowerCase())}`;
    return `<div class="source">Daten © <a href="${esc(url)}" target="_blank" rel="noopener noreferrer">woerter.net</a></div>`;
  }

  function esc(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { show, showLoading, remove };
})();
