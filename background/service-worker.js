chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg.type !== 'lookup') return false;
  lookupWord(msg.word)
    .then(sendResponse)
    .catch(() => sendResponse({ error: 'fetch failed' }));
  return true;
});

async function lookupWord(word) {
  try {
    const res = await fetch(`https://www.woerter.net/?w=${encodeURIComponent(word.toLowerCase())}`);
    const html = await res.text();
    return { html };
  } catch {
    return { error: 'fetch failed' };
  }
}
