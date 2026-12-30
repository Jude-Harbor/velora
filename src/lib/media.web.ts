/** Photos on the web: kept in the browser's cache so they download once. Browsers have no gallery to fill. */
const CACHE = 'velora-photos';
const MAX_WIDTH = 1600;
const ready = new Map<string, string>();
const downloads = new Map<string, Promise<string>>();
const keyFor = (id: string) => `/photo-cache/${id}`;

export async function saveImage(uri: string): Promise<void> {
  const blob = await (await fetch(uri)).blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `velora-${Date.now()}.${blob.type.split('/')[1] || 'jpg'}`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

export const storedImage = (id: string) => ready.get(id);

export function keepImage(id: string, url: string, _received: boolean): Promise<string> {
  let job = downloads.get(id);
  if (!job) {
    job = (async () => {
      const cache = await caches.open(CACHE);
      let response = await cache.match(keyFor(id));
      if (!response) {
        const fetched = await fetch(url);
        if (!fetched.ok) throw new Error('Photo unavailable.');
        await cache.put(keyFor(id), fetched.clone());
        response = fetched;
      }
      const local = URL.createObjectURL(await response.blob());
      ready.set(id, local);
      return local;
    })();
    downloads.set(id, job);
    job.catch(() => downloads.delete(id));
  }
  return job;
}

export function forgetImage(id: string) {
  downloads.delete(id);
  ready.delete(id);
  if (typeof caches !== 'undefined') caches.open(CACHE).then((c) => c.delete(keyFor(id)));
}

export function forgetAllImages() {
  downloads.clear();
  ready.clear();
  if (typeof caches !== 'undefined') caches.delete(CACHE);
}

export async function shrinkImage(uri: string, maxWidth = MAX_WIDTH, format: 'jpeg' | 'png' = 'jpeg'): Promise<string> {
  try {
    const blob = await (await fetch(uri)).blob();
    if (blob.type === 'image/gif') return uri;
    const bitmap = await createImageBitmap(blob);
    const scale = Math.min(1, maxWidth / bitmap.width);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, `image/${format}`, 0.75));
    return small && (format === 'png' || small.size < blob.size) ? URL.createObjectURL(small) : uri;
  } catch {
    return uri;
  }
}
