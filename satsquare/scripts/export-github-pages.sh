#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="${TMPDIR:-/tmp}/sat-square-pages"
rm -rf "$DEST"
mkdir -p "$DEST/src/app/jouer" "$DEST/src/lib" "$DEST/public"

ln -s "$ROOT/node_modules" "$DEST/node_modules"
cp "$ROOT/package.json" "$ROOT/tsconfig.json" "$ROOT/postcss.config.js" "$ROOT/tailwind.config.js" "$DEST/"
if [[ -f "$ROOT/next-env.d.ts" ]]; then
  cp "$ROOT/next-env.d.ts" "$DEST/"
fi
cp -a "$ROOT/public/." "$DEST/public/"
touch "$DEST/public/.nojekyll"

cp "$ROOT/src/app/globals.css" "$DEST/src/app/globals.css"
cp "$ROOT/src/app/jouer/page.tsx" "$DEST/src/app/jouer/page.tsx"
cp "$ROOT/src/lib/arcade.ts" "$DEST/src/lib/arcade.ts"
cp "$ROOT/src/lib/sounds.ts" "$DEST/src/lib/sounds.ts"
cp "$ROOT/github-pages/next.config.mjs" "$DEST/next.config.mjs"
cp "$ROOT/github-pages/src/app/layout.tsx" "$DEST/src/app/layout.tsx"
cp "$ROOT/github-pages/src/app/page.tsx" "$DEST/src/app/page.tsx"

mkdir -p \
  "$DEST/src/app/home" \
  "$DEST/src/app/lightning" \
  "$DEST/src/app/dashboard" \
  "$DEST/src/app/manager" \
  "$DEST/src/app/auth/signin" \
  "$DEST/src/app/auth/signup"

cp "$ROOT/github-pages/src/app/home/page.tsx" "$DEST/src/app/home/page.tsx"
cp "$ROOT/github-pages/src/app/lightning/page.tsx" "$DEST/src/app/lightning/page.tsx"
cp "$ROOT/github-pages/src/app/dashboard/page.tsx" "$DEST/src/app/dashboard/page.tsx"
cp "$ROOT/github-pages/src/app/manager/page.tsx" "$DEST/src/app/manager/page.tsx"
cp "$ROOT/github-pages/src/app/auth/signin/page.tsx" "$DEST/src/app/auth/signin/page.tsx"
cp "$ROOT/github-pages/src/app/auth/signup/page.tsx" "$DEST/src/app/auth/signup/page.tsx"

cd "$DEST"
npx next build
echo "$DEST/out"
