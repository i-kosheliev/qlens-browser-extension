/**
 * QualityPilot background service worker.
 *
 * Currently minimal — it just relays messages from the content script
 * or popup so we have a stable place to add features later (telemetry,
 * authenticated API calls, context menus). Keeping it intentionally
 * small so MV3 cold-starts stay snappy.
 */

chrome.runtime.onInstalled.addListener((details) => {
  if (details.reason === 'install') {
    // Open the welcome page exactly once on first install.
    try {
      chrome.tabs.create({ url: 'https://www.qlens.dev/playground?from=ext-install' });
    } catch (_e) {
      // tabs API may be restricted in some contexts (Firefox AMO review)
      // — fail silently, this is a nice-to-have.
    }
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') {
    sendResponse({ ok: false, error: 'invalid_message' });
    return false;
  }

  if (msg.type === 'ping') {
    sendResponse({ ok: true, pong: true });
    return false;
  }

  // Unknown messages are acknowledged but not processed.
  sendResponse({ ok: false, error: 'unknown_type' });
  return false;
});
