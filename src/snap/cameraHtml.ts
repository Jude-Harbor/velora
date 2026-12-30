/**
 * The filter camera: a small page that runs in an iframe on the web and a WebView on phones, so both behave
 * the same. Video never leaves the device; MediaPipe finds the face locally.
 */
const MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

export const cameraHtml = (library: string) => `<!doctype html>
<html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}canvas{width:100%;height:100%;object-fit:cover}video{display:none}</style></head>
<body><video playsinline muted></video><canvas></canvas>
<script type="module">
const video = document.querySelector('video'), canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d');
const send = (m) => window.ReactNativeWebView ? window.ReactNativeWebView.postMessage(JSON.stringify(m)) : parent.postMessage(m, '*');
let filter = null, art = null, tracker = null, facing = 'user', faces = [], lastTime = -1, hadFace = null;

function load(next) {
  filter = next; art = null;
  if (!next) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => { if (filter === next) art = img; };
  img.onerror = () => send({ error: 'That filter couldn’t load.' });
  img.src = next.imageUrl;
}

window.velora = (m) => {
  // The photo is exactly what is on screen.
  if (m.capture && canvas.width) send({ photo: canvas.toDataURL('image/jpeg', 0.9) });
  if ('filter' in m) load(m.filter);
  if (m.flip) { facing = facing === 'user' ? 'environment' : 'user'; openCamera(); }
};
addEventListener('message', (e) => { if (e.source === parent && e.data && typeof e.data === 'object') window.velora(e.data); });

function frame() {
  requestAnimationFrame(frame);
  const w = video.videoWidth, h = video.videoHeight;
  if (!w || video.readyState < 2) return;
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  // The front camera is mirrored, like a selfie.
  const mirror = facing === 'user';
  ctx.save(); if (mirror) { ctx.translate(w, 0); ctx.scale(-1, 1); } ctx.drawImage(video, 0, 0, w, h); ctx.restore();
  if (!tracker || !art) return;
  if (video.currentTime !== lastTime) {
    lastTime = video.currentTime;
    faces = tracker.detectForVideo(video, performance.now()).faceLandmarks;
  }
  if (hadFace !== (faces.length > 0)) { hadFace = faces.length > 0; send({ face: hadFace }); }
  for (const face of faces) {
    const p = (i) => ({ x: (mirror ? 1 - face[i].x : face[i].x) * w, y: face[i].y * h });
    let a = p(234), b = p(454);
    if (a.x > b.x) [a, b] = [b, a];
    const top = p(10), chin = p(152);
    const size = Math.hypot(b.x - a.x, b.y - a.y);
    const x = (a.x + b.x + top.x + chin.x) / 4, y = (a.y + b.y + top.y + chin.y) / 4;
    const width = filter.width * size, height = width * art.height / art.width;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
    ctx.drawImage(art, filter.offsetX * size - width / 2, filter.offsetY * size - height / 2, width, height);
    ctx.restore();
  }
}

async function openCamera() {
  video.srcObject?.getTracks().forEach((t) => t.stop());
  try {
    video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 720 }, height: { ideal: 1280 } } });
    await video.play();
    return true;
  } catch {
    send({ error: 'Allow camera access to use filters.' });
    return false;
  }
}

async function start() {
  if (!(await openCamera())) return;
  frame();
  send({ ready: true });
  try {
    const { FaceLandmarker, FilesetResolver } = await import('${library}/vision_bundle.mjs');
    tracker = await FaceLandmarker.createFromOptions(await FilesetResolver.forVisionTasks('${library}/wasm'), {
      baseOptions: { modelAssetPath: '${MODEL}' }, runningMode: 'VIDEO', numFaces: 3 });
    // The first detection is slow, so get it out of the way before saying filters are ready.
    tracker.detectForVideo(video, performance.now());
    send({ tracking: true });
  } catch { send({ error: 'Filters couldn’t load. Check your connection and try again.' }); }
}
addEventListener('pagehide', () => video.srcObject?.getTracks().forEach((t) => t.stop()));
start();
</script></body></html>`;
