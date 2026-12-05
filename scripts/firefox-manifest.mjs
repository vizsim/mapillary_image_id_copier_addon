/**
 * Erzeugt aus manifest.json (Chrome) das Manifest für Firefox. Das Chrome-Paket bleibt unverändert.
 *
 * Aufruf (build-release.sh): node scripts/firefox-manifest.mjs <manifest.json> <ziel.json>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

/** Add-on-ID auf addons.mozilla.org. Darf sich nach dem ersten Upload nie mehr ändern. */
export const GECKO_ID = 'mapillary-image-id-copier@vizsim';

/**
 * @param {Object} manifest - manifest.json für Chrome
 * @returns {Object} Manifest für Firefox
 */
export function toFirefoxManifest(manifest) {
  const { options_page: optionsPage, ...rest } = manifest;
  const permissions = rest.permissions || [];
  return {
    ...rest,
    // Das Popup kopiert erst nach Seiten-Auslesen und Sprite-Download. Ohne diese Berechtigung
    // verlangt Firefox für navigator.clipboard.writeText eine unmittelbare Nutzeraktion.
    permissions: permissions.includes('clipboardWrite') ? permissions : [...permissions, 'clipboardWrite'],
    // options_page kennt Firefox nicht in allen Versionen
    ...(optionsPage && { options_ui: { page: optionsPage, open_in_tab: true } }),
    browser_specific_settings: {
      gecko: {
        id: GECKO_ID,
        // data_collection_permissions gibt es ab Firefox 140 (aktuelle ESR)
        strict_min_version: '140.0',
        // Pflicht für neue Add-ons auf addons.mozilla.org: Die Erweiterung sammelt keine Daten
        data_collection_permissions: { required: ['none'] }
      },
      // Firefox für Android kennt data_collection_permissions erst ab Version 142
      gecko_android: { strict_min_version: '142.0' }
    }
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [source, target] = process.argv.slice(2);
  if (!source || !target) {
    console.error('Aufruf: node scripts/firefox-manifest.mjs <manifest.json> <ziel.json>');
    process.exit(1);
  }
  const manifest = JSON.parse(readFileSync(source, 'utf8'));
  writeFileSync(target, `${JSON.stringify(toFirefoxManifest(manifest), null, 2)}\n`);
}
