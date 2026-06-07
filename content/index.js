WoerterSelection.init((word, selRect) => {
  WoerterCard.showLoading(word, selRect);

  try {
    chrome.runtime.sendMessage({ type: 'lookup', word }, response => {
      if (chrome.runtime.lastError) {
        WoerterCard.show({ error: 'connection' }, word, selRect);
        return;
      }
      if (response.error) {
        WoerterCard.show(response, word, selRect);
        return;
      }
      const data = WoerterParser.parse(response.html) ?? { error: 'not found' };
      WoerterCard.show(data, word, selRect);
    });
  } catch {
    WoerterCard.show({ error: 'connection' }, word, selRect);
  }
});
