# Pixelcore
[Upstream](https://github.com/xikhar/pixelcore) · 0.2.0 · d6ed15e496217985402e6ef0f6c37bb6d35d7b42 · [MIT](LICENSE.txt).

This build uses UiBatch, WebGL2 helpers, deterministic fields, wind, pendulums and flight. No gallery, audio, template, package manager or network access is required by the game. The transparent compositor is in pixel/lighting.js.

To reproduce with esbuild 0.28.2 from the repo root, point ENGINE to the pinned checkout’s skills/pixelcore/assets/engine directory.

```sh
esbuild --bundle --format=esm --platform=browser --target=es2020 --tree-shaking=true --minify --banner:js='/*! Pixelcore 0.2.0 · Copyright (c) 2026 Shikhar · MIT · see LICENSE.txt */' --outfile=vendor/pixelcore/village.js "$ENGINE/village.js"
```

Before running that command, copy exports.txt here to village.js inside the temporary upstream engine directory. The game deliberately keeps its own sprite sheets, DOM interactions and Canvas2D fallback independent of WebGL.
