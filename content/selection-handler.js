/* global WoerterSelection */
window.WoerterSelection = (() => {
  let triggerEl = null;
  let onLookupFn = null;

  // Single German word: only letters + umlauts, min 2 chars, no spaces
  const WORD_RE = /^[a-zA-ZäöüÄÖÜß]{2,}$/;

  function removeTrigger() {
    triggerEl?.remove();
    triggerEl = null;
  }

  function showTrigger(word, selRect) {
    removeTrigger();

    triggerEl = document.createElement('div');
    triggerEl.id = 'woerter-trigger';

    // Position: bottom-left of the selection bounding rect
    const left = Math.round(selRect.left + window.scrollX);
    const top = Math.round(selRect.bottom + window.scrollY + 4);

    Object.assign(triggerEl.style, {
      position: 'absolute',
      left: left + 'px',
      top: top + 'px',
      zIndex: '2147483647',
      width: '26px',
      height: '26px',
      borderRadius: '50%',
      background: '#2563eb',
      boxShadow: '0 2px 8px rgba(0,0,0,0.28)',
      cursor: 'pointer',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      userSelect: 'none',
      pointerEvents: 'auto',
    });

    // "W" label inside the trigger
    const label = document.createElement('span');
    Object.assign(label.style, {
      color: '#fff',
      fontSize: '14px',
      fontWeight: 'bold',
      fontFamily: 'Georgia, serif',
      lineHeight: '1',
      pointerEvents: 'none',
    });
    label.textContent = 'W';
    triggerEl.appendChild(label);

    triggerEl.addEventListener('mousedown', e => e.stopPropagation());
    triggerEl.addEventListener('click', e => {
      e.stopPropagation();
      removeTrigger();
      onLookupFn(word, selRect);
    });

    document.body.appendChild(triggerEl);
  }

  function handleMouseUp(e) {
    if (e.target.closest?.('#woerter-trigger, #woerter-card-host')) return;

    // Small delay so the selection is finalised when we read it
    setTimeout(() => {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
        removeTrigger();
        return;
      }

      const word = sel.toString().trim();
      if (!WORD_RE.test(word)) {
        removeTrigger();
        return;
      }

      const range = sel.getRangeAt(0);
      const rect = range.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        removeTrigger();
        return;
      }

      showTrigger(word, rect);
    }, 20);
  }

  function handleMouseDown(e) {
    if (e.target.closest?.('#woerter-trigger, #woerter-card-host')) return;
    removeTrigger();
    WoerterCard.remove();
  }

  function init(onLookup) {
    onLookupFn = onLookup;
    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('mousedown', handleMouseDown);
  }

  return { init, removeTrigger };
})();
