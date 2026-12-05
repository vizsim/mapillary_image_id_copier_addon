#!/bin/bash
# Build-Script für das Release
# Erstellt zwei ZIP-Archive mit allen notwendigen Dateien:
#   releases/<name>-v<version>.zip          für Chrome (manifest.json unverändert)
#   releases/<name>-v<version>-firefox.zip  für Firefox (Manifest aus scripts/firefox-manifest.mjs)

set -e

# Variablen
VERSION=$(grep '"version"' manifest.json | cut -d'"' -f4)
EXTENSION_NAME="mapillary_image_id_copier_addon"
RELEASE_DIR="release"
RELEASES_DIR="releases"
ZIP_PATH="${RELEASES_DIR}/${EXTENSION_NAME}-v${VERSION}.zip"
FIREFOX_ZIP_PATH="${RELEASES_DIR}/${EXTENSION_NAME}-v${VERSION}-firefox.zip"

# Dateien, die in die Erweiterung gehören
FILES=(manifest.json popup.html popup.js options.html options.js lib logo.png LICENSE README.md)

# Farben für Output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Packt den Inhalt eines Ordners in ein ZIP (Pfad relativ zum Projektordner)
make_zip() {
    local source_dir="$1"
    local zip_path="$2"
    rm -f "${zip_path}"

    if command -v zip &> /dev/null; then
        (cd "${source_dir}" && zip -qr "../${zip_path}" . -x "*.DS_Store" -x "*__MACOSX*")
    elif command -v python3 &> /dev/null; then
        python3 - "${source_dir}" "${zip_path}" <<'PYTHON'
import os
import sys
import zipfile

source_dir, zip_path = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as z:
    for root, dirs, files in os.walk(source_dir):
        for f in files:
            if '.DS_Store' not in f and '__MACOSX' not in root:
                file_path = os.path.join(root, f)
                z.write(file_path, os.path.relpath(file_path, source_dir))
PYTHON
    else
        echo -e "${RED}Error: Neither 'zip' nor 'python3' is available.${NC}"
        echo "Please install zip: sudo apt-get install zip"
        echo "Or install python3: sudo apt-get install python3"
        rm -rf "${RELEASE_DIR}"
        exit 1
    fi
    echo "ZIP created: ${zip_path}"
}

if ! command -v node &> /dev/null; then
    echo -e "${RED}Error: node is not available (needed for the Firefox manifest).${NC}"
    exit 1
fi

echo -e "${BLUE}Building release for version ${VERSION}...${NC}"

rm -rf "${RELEASE_DIR}"
mkdir -p "${RELEASES_DIR}"

# Chrome
echo "Copying files for Chrome..."
mkdir -p "${RELEASE_DIR}"
cp -r "${FILES[@]}" "${RELEASE_DIR}/"
make_zip "${RELEASE_DIR}" "${ZIP_PATH}"

# Firefox: dieselben Dateien, nur das Manifest wird ersetzt
echo "Creating Firefox manifest..."
node scripts/firefox-manifest.mjs manifest.json "${RELEASE_DIR}/manifest.json"
make_zip "${RELEASE_DIR}" "${FIREFOX_ZIP_PATH}"

# Cleanup
rm -rf "${RELEASE_DIR}"

echo -e "${GREEN}✓ Release created: ${ZIP_PATH}${NC}"
echo -e "${GREEN}✓ Release created: ${FIREFOX_ZIP_PATH}${NC}"
echo ""
echo "Next steps:"
echo "1. Test Chrome: unzip ${ZIP_PATH} and load the folder via chrome://extensions/ (Load unpacked)"
echo "2. Test Firefox: about:debugging#/runtime/this-firefox → Load Temporary Add-on → ${FIREFOX_ZIP_PATH}"
echo "3. Publish: push the tag, GitHub Actions builds both ZIPs and creates the release (see RELEASE.md):"
echo "   git tag v${VERSION} && git push origin v${VERSION}"
echo ""
