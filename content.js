/**
 * QualityPilot content script.
 *
 * Scans GitHub PR pages for failing check-runs and injects a
 * "Try QualityPilot fix" button next to each failing check.
 *
 * The button opens https://www.qlens.dev/playground?example=<name>&from=ext
 * in a new tab so the developer can paste their failing test output and
 * get an AI-generated fix without leaving GitHub.
 *
 * GitHub renders PR pages dynamically (Turbo navigations, deferred check
 * panels), so we use a MutationObserver to keep buttons attached as new
 * checks arrive.
 */

(function () {
  'use strict';

  const PLAYGROUND_URL = 'https://www.qlens.dev/playground';
  const BUTTON_CLASS = 'qlens-fix-btn';
  const BUTTON_FLAG = 'data-qlens-injected';

  /**
   * Build the playground URL with the failing test name pre-filled as a hint.
   * @param {string} testName
   * @returns {string}
   */
  function buildPlaygroundUrl(testName) {
    const url = new URL(PLAYGROUND_URL);
    if (testName) {
      url.searchParams.set('example', testName);
    }
    url.searchParams.set('from', 'ext');
    return url.toString();
  }

  /**
   * Create the injected button element.
   * @param {string} testName
   * @returns {HTMLAnchorElement}
   */
  function createButton(testName) {
    const a = document.createElement('a');
    a.className = `${BUTTON_CLASS} btn btn-sm`;
    a.setAttribute(BUTTON_FLAG, 'true');
    a.setAttribute('rel', 'noopener noreferrer');
    a.setAttribute('target', '_blank');
    a.href = buildPlaygroundUrl(testName);
    a.style.marginLeft = '8px';
    a.style.fontSize = '12px';
    a.title = 'Open this failing check in QualityPilot Playground (no account required)';
    a.textContent = 'Try QualityPilot fix';
    return a;
  }

  /**
   * Decide whether a given check-run row represents a failing check.
   * GitHub uses several markers (data attributes, SVG class, octicon name).
   * We accept any strong failure signal.
   * @param {Element} row
   */
  function isFailingCheck(row) {
    if (!row) return false;
    const status = (row.getAttribute('data-status') || '').toLowerCase();
    if (status === 'failure' || status === 'error' || status === 'cancelled' || status === 'timed_out') {
      return true;
    }
    // Octicon class fallback used by older renderings.
    if (row.querySelector('.octicon-x, .color-fg-danger, [aria-label="failed"], [aria-label="Failing"]')) {
      return true;
    }
    return false;
  }

  /**
   * Pull a human-readable check name out of a row.
   * @param {Element} row
   * @returns {string}
   */
  function extractCheckName(row) {
    const nameEl =
      row.querySelector('[data-testid="check-run-name"]') ||
      row.querySelector('.merge-status-item-name') ||
      row.querySelector('strong') ||
      row.querySelector('a');
    if (nameEl && nameEl.textContent) {
      return nameEl.textContent.trim().slice(0, 200);
    }
    return '';
  }

  /**
   * Find candidate check-run rows on the page. GitHub has rendered them in
   * several different containers over the years; we union the selectors so
   * the extension keeps working as the UI evolves.
   * @returns {Element[]}
   */
  function findCheckRows(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const selectors = [
      '.merge-status-item',
      '[data-testid="check-run-row"]',
      '.js-check-run',
      '.branch-action-item'
    ];
    const out = [];
    selectors.forEach((sel) => {
      scope.querySelectorAll(sel).forEach((el) => out.push(el));
    });
    return out;
  }

  /**
   * Inject the fix button into one row, if it qualifies and is not already
   * injected. Returns true if a button was added.
   * @param {Element} row
   */
  function injectInto(row) {
    if (!row || row.querySelector(`.${BUTTON_CLASS}`)) return false;
    if (!isFailingCheck(row)) return false;
    const name = extractCheckName(row);
    const btn = createButton(name);
    // Prefer an action-bar area if present, otherwise append to the row.
    const actionArea =
      row.querySelector('.merge-status-item-actions') ||
      row.querySelector('[data-testid="check-run-actions"]') ||
      row;
    actionArea.appendChild(btn);
    return true;
  }

  /**
   * Scan the whole page (or a subtree) and inject buttons where missing.
   * @param {Element=} root
   * @returns {number} number of buttons injected
   */
  function scan(root) {
    let added = 0;
    findCheckRows(root).forEach((row) => {
      if (injectInto(row)) added += 1;
    });
    return added;
  }

  // Initial pass.
  scan();

  // Watch for late-loaded check panels (Turbo navigation, deferred fetch).
  if (typeof MutationObserver !== 'undefined') {
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        m.addedNodes.forEach((node) => {
          if (node.nodeType === 1) {
            scan(node);
          }
        });
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  // Expose for tests (no-op in production browsers — module scope is private).
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
      buildPlaygroundUrl,
      createButton,
      isFailingCheck,
      extractCheckName,
      findCheckRows,
      injectInto,
      scan,
      BUTTON_CLASS
    };
  }
})();
