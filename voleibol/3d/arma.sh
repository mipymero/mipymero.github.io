#!/bin/sh
# Junta el 3D en ../tres.js. Necesita esbuild y three (0.188.0): TRES=carpeta donde se hizo `npm i three@0.188.0 esbuild`
cd "$(dirname "$0")" && NODE_PATH="$TRES/node_modules" "$TRES/node_modules/.bin/esbuild" fuente.js --bundle --minify --loader:.bin=binary --loader:.webp=dataurl --format=esm --target=es2021 --legal-comments=inline --outfile="${1:-../tres.js}"
