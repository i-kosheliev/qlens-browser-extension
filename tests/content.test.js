/**
 * Tests for content.js — runs in jsdom.
 *
 * We require() the script after setting up a fake DOM and a `module.exports`
 * hook (the IIFE inside content.js exposes its helpers when running under
 * Node, so we can drive them directly from tests).
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONTENT_SRC = readFileSync(path.join(__dirname, '..', 'content.js'), 'utf8');

/**
 * Load content.js inside a fresh VM context that shares this jsdom's
 * window/document. The script's IIFE will assign helpers to module.exports.
 */
function loadContentScript() {
  const sandboxModule = { exports: {} };
  const ctx = vm.createContext({
    window: globalThis.window,
    document: globalThis.document,
    MutationObserver: globalThis.MutationObserver,
    URL: globalThis.URL,
    module: sandboxModule,
    console
  });
  vm.runInContext(CONTENT_SRC, ctx);
  return sandboxModule.exports;
}

/** Build a minimal fake PR check-runs section. */
function buildCheckList() {
  document.body.innerHTML = `
    <div id="partial-pull-merging">
      <div class="merge-status-list">
        <div class="merge-status-item" data-status="success">
          <span class="merge-status-item-name">build / lint</span>
          <div class="merge-status-item-actions"></div>
        </div>
        <div class="merge-status-item" data-status="failure">
          <span class="merge-status-item-name">ci / unit-tests</span>
          <div class="merge-status-item-actions"></div>
        </div>
        <div class="merge-status-item" data-status="error">
          <span class="merge-status-item-name">e2e / playwright</span>
          <div class="merge-status-item-actions"></div>
        </div>
      </div>
    </div>
  `;
}

describe('content.js', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('builds a playground URL with from=ext and the test name', () => {
    const { buildPlaygroundUrl } = loadContentScript();
    const url = buildPlaygroundUrl('ci / unit-tests');
    expect(url).toMatch(/^https:\/\/www\.qlens\.dev\/playground\?/);
    expect(url).toContain('from=ext');
    expect(url).toContain('example=');
    // URL constructor encodes spaces as +; either + or %20 is acceptable.
    expect(url).toMatch(/example=ci(\+|%20)%2F(\+|%20)unit-tests/);
  });

  it('omits the example parameter when no test name is given', () => {
    const { buildPlaygroundUrl } = loadContentScript();
    const url = buildPlaygroundUrl('');
    expect(url).toContain('from=ext');
    expect(url).not.toContain('example=');
  });

  it('detects failing checks via data-status', () => {
    const { isFailingCheck } = loadContentScript();
    const fail = document.createElement('div');
    fail.setAttribute('data-status', 'failure');
    const ok = document.createElement('div');
    ok.setAttribute('data-status', 'success');
    expect(isFailingCheck(fail)).toBe(true);
    expect(isFailingCheck(ok)).toBe(false);
  });

  it('extracts the check name from the row', () => {
    const { extractCheckName } = loadContentScript();
    const row = document.createElement('div');
    row.innerHTML = '<span class="merge-status-item-name">  ci / unit-tests  </span>';
    expect(extractCheckName(row)).toBe('ci / unit-tests');
  });

  it('injects exactly one button per failing check and none for passing ones', () => {
    buildCheckList();
    // loadContentScript() runs the IIFE, which performs an initial scan().
    const { BUTTON_CLASS } = loadContentScript();
    const buttons = document.querySelectorAll(`.${BUTTON_CLASS}`);
    expect(buttons.length).toBe(2); // failure + error, success is skipped
    // Make sure each button is inside a failing row's actions area.
    buttons.forEach((btn) => {
      const row = btn.closest('.merge-status-item');
      expect(row).not.toBeNull();
      const status = row.getAttribute('data-status');
      expect(['failure', 'error']).toContain(status);
    });
  });

  it('is idempotent — re-running scan does not duplicate buttons', () => {
    buildCheckList();
    const { scan, BUTTON_CLASS } = loadContentScript();
    scan();
    scan();
    scan();
    const buttons = document.querySelectorAll(`.${BUTTON_CLASS}`);
    expect(buttons.length).toBe(2);
  });

  it('button has the right text, target, and href', () => {
    buildCheckList();
    const { scan, BUTTON_CLASS } = loadContentScript();
    scan();
    const btn = document.querySelector(`.${BUTTON_CLASS}`);
    expect(btn.textContent).toContain('Try QualityPilot fix');
    expect(btn.getAttribute('target')).toBe('_blank');
    expect(btn.getAttribute('rel')).toBe('noopener noreferrer');
    expect(btn.getAttribute('href')).toMatch(/^https:\/\/www\.qlens\.dev\/playground\?/);
    expect(btn.getAttribute('href')).toContain('from=ext');
  });

  it('falls back to octicon-x detection when data-status is absent', () => {
    document.body.innerHTML = `
      <div class="merge-status-item">
        <svg class="octicon octicon-x"></svg>
        <strong>legacy / job</strong>
        <div class="merge-status-item-actions"></div>
      </div>
    `;
    const { BUTTON_CLASS } = loadContentScript();
    expect(document.querySelectorAll(`.${BUTTON_CLASS}`).length).toBe(1);
  });
});
