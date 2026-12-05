// Tests für scripts/firefox-manifest.mjs — ausführen mit: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { toFirefoxManifest, GECKO_ID } from '../scripts/firefox-manifest.mjs';

const manifest = JSON.parse(readFileSync(new URL('../manifest.json', import.meta.url), 'utf8'));
const firefox = toFirefoxManifest(manifest);

test('Firefox-Manifest: feste ID, Mindestversion und keine Datensammlung', () => {
  assert.deepEqual(firefox.browser_specific_settings, {
    gecko: {
      id: GECKO_ID,
      strict_min_version: '140.0',
      data_collection_permissions: { required: ['none'] }
    },
    gecko_android: { strict_min_version: '142.0' }
  });
});

test('Firefox-Manifest: Einstellungsseite über options_ui im eigenen Tab', () => {
  assert.equal(firefox.options_page, undefined);
  assert.deepEqual(firefox.options_ui, { page: manifest.options_page, open_in_tab: true });
});

test('Firefox-Manifest: clipboardWrite zusätzlich, sonst alles wie bei Chrome', () => {
  assert.deepEqual(firefox.permissions, [...manifest.permissions, 'clipboardWrite']);
  for (const key of ['manifest_version', 'name', 'version', 'description', 'action', 'icons']) {
    assert.deepEqual(firefox[key], manifest[key], key);
  }
});

test('Firefox-Manifest: Chrome-Manifest bleibt unverändert, clipboardWrite nicht doppelt', () => {
  const before = structuredClone(manifest);
  const twice = toFirefoxManifest(toFirefoxManifest(manifest));
  assert.deepEqual(manifest, before);
  assert.equal(twice.permissions.filter((permission) => permission === 'clipboardWrite').length, 1);
});
