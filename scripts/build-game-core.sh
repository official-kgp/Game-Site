#!/usr/bin/env bash
set -euo pipefail

if ! command -v emcmake >/dev/null 2>&1; then
  echo "Emscripten is required. Activate the emsdk environment before building." >&2
  exit 1
fi

emcmake cmake -S game-core -B .build/game-core -DCMAKE_BUILD_TYPE=Release
cmake --build .build/game-core --config Release --parallel
