// The website serves the face tracker itself instead of loading code from another company's server.
const fs = require('fs');
const path = require('path');

const from = path.join(__dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision');
const to = path.join(__dirname, '..', 'public', 'mediapipe');
fs.mkdirSync(path.join(to, 'wasm'), { recursive: true });
for (const file of ['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm']) {
  fs.copyFileSync(path.join(from, file), path.join(to, file));
}
