#!/bin/sh
set -ex

rm -rf _build

glib-compile-schemas schemas &

# Transpile to JavaScript

for proj in ${PROJECTS}; do
    mkdir -p _build/"${proj}"
    tsc --p src/"${proj}"
done

tsc

wait

# Copy the compiled JavaScript into the build directory

cp -r metadata.json icons schemas *.css _build &

for src in $(find target -name '*.js'); do
    cp "${src}" "$(echo "${src}" | sed s#target#_build#g)"
done

wait
