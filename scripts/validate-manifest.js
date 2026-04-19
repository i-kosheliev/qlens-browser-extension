#!/usr/bin/env node
/**
 * Tiny MV3 manifest validator.
 *
 * Doesn't replace `web-ext lint` (you should still run that before
 * submitting to AMO), but catches the most common shape mistakes
 * during regular development and CI.
 */
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const manifestPath = path.join(root, 'manifest.json');

let raw;
try {
  raw = fs.readFileSync(manifestPath, 'utf8');
} catch (e) {
  console.error(`cannot read manifest.json: ${e.message}`);
  process.exit(1);
}

let manifest;
try {
  manifest = JSON.parse(raw);
} catch (e) {
  console.error(`manifest.json is not valid JSON: ${e.message}`);
  process.exit(1);
}

const errors = [];

function require_(field, type) {
  if (!(field in manifest)) {
    errors.push(`missing required field: ${field}`);
    return;
  }
  const actual = Array.isArray(manifest[field]) ? 'array' : typeof manifest[field];
  if (type && actual !== type) {
    errors.push(`field ${field} must be ${type}, got ${actual}`);
  }
}

require_('manifest_version', 'number');
if (manifest.manifest_version !== 3) {
  errors.push(`manifest_version must be 3, got ${manifest.manifest_version}`);
}

require_('name', 'string');
require_('description', 'string');
require_('version', 'string');
if (manifest.version && !/^\d+(\.\d+){0,3}$/.test(manifest.version)) {
  errors.push(`version "${manifest.version}" is not a valid Chrome version string (digits and dots, max 4 parts)`);
}

require_('permissions', 'array');
require_('host_permissions', 'array');
require_('icons', 'object');

['16', '48', '128'].forEach((sz) => {
  if (!manifest.icons || !manifest.icons[sz]) {
    errors.push(`icons.${sz} is required`);
  } else {
    const p = path.join(root, manifest.icons[sz]);
    if (!fs.existsSync(p)) {
      errors.push(`icons.${sz} points to missing file: ${manifest.icons[sz]}`);
    }
  }
});

if (manifest.background) {
  if (!manifest.background.service_worker) {
    errors.push('background.service_worker is required (MV3 does not allow background pages)');
  } else if (!fs.existsSync(path.join(root, manifest.background.service_worker))) {
    errors.push(`background.service_worker file missing: ${manifest.background.service_worker}`);
  }
}

if (manifest.content_scripts && Array.isArray(manifest.content_scripts)) {
  manifest.content_scripts.forEach((cs, i) => {
    if (!Array.isArray(cs.matches) || cs.matches.length === 0) {
      errors.push(`content_scripts[${i}].matches must be a non-empty array`);
    }
    if (!Array.isArray(cs.js) || cs.js.length === 0) {
      errors.push(`content_scripts[${i}].js must be a non-empty array`);
    } else {
      cs.js.forEach((file) => {
        if (!fs.existsSync(path.join(root, file))) {
          errors.push(`content_scripts[${i}] references missing file: ${file}`);
        }
      });
    }
  });
}

if (manifest.action) {
  if (manifest.action.default_popup && !fs.existsSync(path.join(root, manifest.action.default_popup))) {
    errors.push(`action.default_popup file missing: ${manifest.action.default_popup}`);
  }
}

if (errors.length) {
  console.error('manifest.json validation failed:');
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`manifest.json OK (v${manifest.version}, MV3)`);
