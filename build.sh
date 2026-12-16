#!/bin/sh
set -eu
node verify.mjs
./node_modules/.bin/esbuild main.js --bundle --target=es2022 --minify --format=esm --outfile=dist/app.js
