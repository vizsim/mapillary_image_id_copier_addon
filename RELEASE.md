# Release-Anleitung

Releases entstehen automatisch über GitHub Actions, sobald ein Versions-Tag (`v0.5`, `v1.0`, …) gepusht wird.

## Ablauf

1. **Version anheben** in `manifest.json`, z. B. `"version": "0.5"`.
2. **CHANGELOG.md ergänzen**: neuer Abschnitt `## [0.5] - JJJJ-MM-TT`, oder einen vorhandenen Abschnitt `## [Unreleased]` so umbenennen. Dieser Abschnitt wird zu den Release-Notes.
3. **Lokal testen**: `node --test` ausführen (Node 22), dann in `chrome://extensions/` den Projektordner als entpackte Erweiterung laden und durchklicken. Zur Fehlersuche im Popup rechtsklicken und „Untersuchen“ wählen. Für Firefox mit `./build-release.sh` bauen und das ZIP mit `-firefox` im Namen in `about:debugging#/runtime/this-firefox` laden (siehe unten).
4. **Committen und pushen**:

   ```bash
   git commit -am "release 0.5"
   git push
   ```

5. **Tag setzen und pushen**:

   ```bash
   git tag v0.5
   git push origin v0.5
   ```

Der Workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) prüft dann, ob der Tag zur Version in `manifest.json` passt, und führt die Tests aus. Danach liest er die Release-Notes aus `CHANGELOG.md`, baut die ZIPs für Chrome und Firefox mit `build-release.sh` und legt das Release unter [GitHub Releases](https://github.com/vizsim/mapillary_image_id_copier_addon/releases) an.

## Wenn der Workflow fehlschlägt

Den Grund zeigt der Tab **Actions** auf GitHub. Typisch sind ein Tag, der nicht zur Version in `manifest.json` passt, oder ein fehlender Abschnitt in `CHANGELOG.md`. Dann den Tag löschen, den Fehler beheben und den Tag neu setzen:

```bash
git tag -d v0.5
git push origin :refs/tags/v0.5
```

## ZIP lokal bauen

```bash
./build-release.sh
```

Das Skript braucht Node. Die ZIPs landen in `releases/` und werden von Git ignoriert. Die ZIPs bis v0.3 liegen noch im Repository, neuere gibt es nur unter GitHub Releases.

- `mapillary_image_id_copier_addon-v<version>.zip` für Chrome
- `mapillary_image_id_copier_addon-v<version>-firefox.zip` für Firefox

Beide enthalten `manifest.json`, `popup.html`, `popup.js`, `options.html`, `options.js`, `lib/`, `logo.png`, `LICENSE` und `README.md`. Sie unterscheiden sich nur im Manifest: Für Firefox erzeugt [`scripts/firefox-manifest.mjs`](scripts/firefox-manifest.mjs) es aus `manifest.json` und ergänzt die Add-on-ID, die Angabe „keine Datensammlung“, `options_ui` und `clipboardWrite`.

## Chrome Web Store

Neue Versionen lädst du von Hand im [Developer Dashboard](https://chrome.google.com/webstore/devconsole) hoch: unter *Paket* das ZIP aus dem GitHub-Release hochladen und zur Überprüfung einreichen. Die Kurzbeschreibung im Store kommt aus `description` in `manifest.json`. Beschreibung und Screenshots (1280×800) für den Store-Eintrag liegen in `docs/store/`.

Chrome Web Store und Firefox Add-ons sind unabhängig voneinander. Eine neue Version muss nicht in beiden Stores erscheinen.

## Firefox Add-ons (addons.mozilla.org)

Vor dem Upload das Firefox-ZIP prüfen:

```bash
mkdir -p /tmp/ff && unzip -o releases/mapillary_image_id_copier_addon-v<version>-firefox.zip -d /tmp/ff
npx web-ext lint --source-dir /tmp/ff
```

Es darf keine Fehler geben. Die Warnungen `ICON_SIZE_INVALID` (ein 512-px-Logo für alle Icon-Größen) sind unkritisch.

**Erster Upload:** Im [Developer Hub](https://addons.mozilla.org/developers/) ein neues Add-on einreichen, die Veröffentlichung auf addons.mozilla.org (gelistet) wählen und das ZIP mit `-firefox` im Namen hochladen. Der Code ist nicht minifiziert, auf die Frage nach Quellcode also mit Nein antworten. Beschreibung und Screenshots aus `docs/store/` lassen sich übernehmen, die Zusammenfassung kommt aus `description` in `manifest.json`. Lizenz: MIT.

**Updates:** Im Developer Hub beim Add-on eine neue Version hochladen. Jede Version muss eine höhere Versionsnummer haben als die letzte auf addons.mozilla.org.

Die Add-on-ID `mapillary-image-id-copier@vizsim` (in `scripts/firefox-manifest.mjs`) darf sich nach dem ersten Upload nie mehr ändern, sonst gilt jede Version als neues Add-on.
