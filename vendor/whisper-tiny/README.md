# Offline English recognition

This optional download runs only after a learner enables on-device recognition.
The application starts its own module worker in `talk/offline.js` and uses only
the single-threaded WASM runtime. The browser may cache the public model.
Audio and transcripts are kept in memory and never sent to a service.

## Source files

- `tiny.en.bin` is OpenAI Whisper tiny.en quantized to Q5_1 for whisper.cpp.
  The original [model file](https://huggingface.co/ggerganov/whisper.cpp/blob/0b364b566045a405be7225ee1e415a073e04da77/ggml-tiny.en-q5_1.bin)
  is unchanged apart from its filename.
- `index.js`, `wasm/whisper-node.js` and `wasm/whisper-node.wasm` are unmodified
  files from [@fugood/node-whisper-wasm 1.2.0-rc.3](https://github.com/mybigday/whisper.node/tree/b474a15d218825d2e8d5acecf5140680db760cab).
  Package integrity is `sha512-3r0MHhLCHDN/oQUD8bF883bV60b7Meu9xOikq8JHEwqRNqkJcKtDbw8UCULrGA35HqwSdsyP94wKzu1mEN5S4w==`.
- MIT permissions and notices for [OpenAI Whisper](https://github.com/openai/whisper),
  [whisper.node](https://github.com/mybigday/whisper.node) and
  [whisper.cpp](https://github.com/ggml-org/whisper.cpp) are included in LICENSE.

Run `shasum -a 256 -c SHA256SUMS` in this folder to check the vendored files.
