/**
 * QualityPilot popup script.
 *
 * Lets the user paste an optional API key (for the paid /api/v1/* tier).
 * Stored in chrome.storage.local — never sent anywhere by the popup itself.
 */

(function () {
  'use strict';

  const STORAGE_KEY = 'qlens_api_key';
  const input = document.getElementById('api-key');
  const saveBtn = document.getElementById('save');
  const clearBtn = document.getElementById('clear');
  const msg = document.getElementById('msg');

  function show(text, ok) {
    msg.textContent = text;
    msg.className = ok ? 'ok' : 'err';
    setTimeout(() => {
      msg.textContent = '';
      msg.className = '';
    }, 2500);
  }

  function load() {
    if (!chrome || !chrome.storage || !chrome.storage.local) return;
    chrome.storage.local.get([STORAGE_KEY], (result) => {
      if (chrome.runtime.lastError) return;
      if (result && typeof result[STORAGE_KEY] === 'string') {
        input.value = result[STORAGE_KEY];
      }
    });
  }

  function save() {
    const value = (input.value || '').trim();
    if (value && !/^[a-zA-Z0-9_-]{8,200}$/.test(value)) {
      show('Invalid key format', false);
      return;
    }
    chrome.storage.local.set({ [STORAGE_KEY]: value }, () => {
      if (chrome.runtime.lastError) {
        show('Failed to save', false);
        return;
      }
      show(value ? 'Saved' : 'Cleared', true);
    });
  }

  function clear() {
    input.value = '';
    chrome.storage.local.remove([STORAGE_KEY], () => {
      if (chrome.runtime.lastError) {
        show('Failed to clear', false);
        return;
      }
      show('Cleared', true);
    });
  }

  saveBtn.addEventListener('click', save);
  clearBtn.addEventListener('click', clear);
  load();
})();
