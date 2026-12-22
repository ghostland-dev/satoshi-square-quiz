#!/usr/bin/env bash
# Builds the static demo for GitHub Pages and prints the output folder.
#
# A static export cannot hold API routes or middleware, so the build runs on a
# copy that only keeps the pages working without a server.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
WORK="$ROOT/.pages"
PAGES=(home game manager jouer lightning)

rm -rf "$WORK"
mkdir -p "$WORK/src/app" "$WORK/public"

ln -s "$ROOT/node_modules" "$WORK/node_modules"
cp "$ROOT"/{package.json,tsconfig.json,postcss.config.js,tailwind.config.js,next.config.mjs} "$WORK/"
cp -r "$ROOT"/src/{assets,components,context,game,hooks,lib,types} "$WORK/src/"
rm -rf "$WORK/src/lib/currentUser.ts" "$WORK/src/lib/wallet/server.ts"
find "$WORK/src" -name '__tests__' -type d -prune -exec rm -rf {} +

cp "$ROOT"/src/app/{page.tsx,layout.tsx,providers.tsx,globals.css,game.css,admin.css,favicon.ico} "$WORK/src/app/"
for page in "${PAGES[@]}"; do cp -r "$ROOT/src/app/$page" "$WORK/src/app/"; done

cp -r "$ROOT/public/sounds" "$WORK/public/"
cp "$ROOT"/public/*.png "$ROOT"/public/manifest.json "$WORK/public/"
touch "$WORK/public/.nojekyll"

cd "$WORK"
export NEXT_PUBLIC_STATIC_DEMO=1
export NEXT_PUBLIC_BASE_PATH="${NEXT_PUBLIC_BASE_PATH-/satoshi-square-quiz}"
npx next build
echo "Static demo built in $WORK/out"
