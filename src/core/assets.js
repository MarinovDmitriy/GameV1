// Asset access. Binary assets are separate hashed files (esbuild `file` loader → ./assets/<name>-<hash>.<ext>);
// importing one yields its URL. The boot preloader (src/index.template.html) downloads every listed asset once,
// with a progress screen, and keeps the bytes as Blobs in window.__ASSET_BLOB; the service worker (docs/sw.js)
// caches them across visits (hashed names → an update only downloads what changed).
// Modules resolve through these helpers so a preloaded asset is never fetched twice; anything not preloaded
// (or a failed preload) falls back to the network URL.
const blobs = () => (typeof window !== 'undefined' && window.__ASSET_BLOB) || {};
const urls = {};

/** URL to hand to loaders (TextureLoader, <img>): a blob: URL when preloaded, else the file URL. */
export function assetUrl(u) {
  if (urls[u]) return urls[u];
  const b = blobs()[u];
  return (urls[u] = b && typeof URL !== 'undefined' && URL.createObjectURL ? URL.createObjectURL(b) : u);
}

/** ArrayBuffer of an asset (GLB). Uses the preloaded Blob, else XHR (works on file:// in test browsers too). */
export function assetBuffer(u) {
  const b = blobs()[u];
  if (b) return b.arrayBuffer();
  if (u.startsWith('Z2xURg')) {   // preview tools bundle GLBs inline as raw base64 ('glTF' magic)
    const bin = atob(u), a = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
    return Promise.resolve(a.buffer);
  }
  return new Promise((res, rej) => {
    const x = new XMLHttpRequest(); x.open('GET', u); x.responseType = 'arraybuffer';
    x.onload = () => (x.status === 200 || (x.status === 0 && x.response) ? res(x.response) : rej(new Error(`${u}: ${x.status}`)));
    x.onerror = () => rej(new Error(`${u}: network`)); x.send();
  });
}

/** Pick the URL of a texture tier pair (files named *_q1 = 1K / *_q2 = 2K) by Settings → Graphics → Texture Quality. */
export function tierUrl(q1, q2, texQ) { return assetUrl(texQ >= 2 ? q2 : q1); }
