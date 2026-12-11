#!/usr/bin/env bash
# Promote /preview/ to the live site root. Run from the repo root, review `git diff`, then commit + push.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ -f preview/index.html ] || { echo "no preview/ found"; exit 1; }
mkdir -p assets property-managers service-area
cp preview/index.html preview/site.css preview/site.js preview/portfolio.json preview/404.html .
cp preview/property-managers/index.html property-managers/index.html
cp preview/service-area/index.html service-area/index.html
cp -r preview/assets/fonts preview/assets/work assets/
cp preview/assets/logo.png preview/assets/logo.webp assets/
# Preview pages are noindex; make the promoted pages indexable again
for f in index.html property-managers/index.html service-area/index.html; do
  sed -i 's#<meta name="robots" content="noindex, nofollow"><!-- PREVIEW-ONLY[^>]*-->#<meta name="robots" content="index, follow, max-image-preview:large">#' "$f"
  grep -q 'content="index, follow' "$f" || { echo "robots tag not updated in $f"; exit 1; }
  grep -q 'google-site-verification' "$f" || [ "$f" != index.html ] || { echo "GSC tag missing"; exit 1; }
done
# Drop the preview folder and its robots.txt rule
git rm -r -q preview
sed -i '\#^Disallow: /preview/#d' robots.txt
# The portfolio build script now targets the root
sed -i 's#else "preview")#else ".")#' tools/build_portfolio.py
# Refresh sitemap dates
today=$(date +%F); sed -i "s#<lastmod>[0-9-]*</lastmod>#<lastmod>${today}</lastmod>#g" sitemap.xml
echo "Promoted. Old styles.css is no longer referenced by any page and can be removed. Review: git status && git diff --stat"
