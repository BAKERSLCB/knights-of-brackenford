#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
dest=${1:?Choose a dedicated output directory}
mkdir -p "$dest"
node_modules/.bin/esbuild clashes/main.ts --bundle --target=safari15 --minify --outfile="$dest/duel.js"
cp clashes/index.html src/art/knights/assets/type/{jersey-10.woff2,OFL-Jersey-10.txt} "$dest/"
printf '/*\n  X-Robots-Tag: noindex, nofollow\n  Cache-Control: no-cache\n' > "$dest/_headers"
