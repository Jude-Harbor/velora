import { db } from '@/lib/supabase';
import { forgetAllImages } from '@/lib/media';
import { readFile } from '@/lib/readFile';
import { Emitter } from '../emitter';

export const emitters = { chat: new Emitter(), profile: new Emitter(), status: new Emitter(), settings: new Emitter() };

/** Anything cached from the server is stale when its version moves on. */
export const versions = { chat: 1, profile: 1, status: 1, settings: 1 };
export type Area = keyof typeof versions;

export function invalidate(...areas: Area[]) {
  for (const a of areas) {
    versions[a] += 1;
    emitters[a].emit();
  }
}

/**
 * Server data kept in memory and on the device. A read answers at once with what we have and refreshes in the
 * background, emitting when new data lands; only the very first read waits for the network.
 */
export function cached<T>(area: Area, name: string, load: () => Promise<T>) {
  let value: T | undefined;
  let seen = 0;
  let pending: { version: number; promise: Promise<T> } | undefined;
  let owner = '';
  const storageKey = () => `velora:${owner}:${name}`;

  function refresh(): Promise<T> {
    const version = versions[area];
    if (pending?.version === version) return pending.promise;
    const forUser = owner;
    const promise = load().then((next) => {
      if (forUser !== owner || version < seen) return value ?? next; // signed out, or an older answer
      const changed = JSON.stringify(next) !== JSON.stringify(value);
      value = next;
      seen = version;
      try {
        if (owner) localStorage.setItem(storageKey(), JSON.stringify(next));
      } catch {
        /* storage full: memory still works */
      }
      if (changed) emitters[area].emit();
      return next;
    });
    pending = { version, promise };
    promise.catch(() => {
      if (pending?.promise === promise) pending = undefined;
    });
    return promise;
  }

  return {
    async get(): Promise<T> {
      const id = (await userId()) ?? '';
      if (id !== owner) {
        owner = id;
        value = undefined;
        pending = undefined;
        seen = 0;
        try {
          const saved = id ? localStorage.getItem(storageKey()) : null;
          if (saved) value = JSON.parse(saved) as T;
        } catch {
          /* ignore a damaged copy */
        }
      }
      if (value === undefined) return refresh();
      if (seen !== versions[area]) refresh().catch(() => {});
      return value;
    },
    /** Waits for the server, for when the caller needs something just created. */
    async fresh(): Promise<T> {
      await this.get();
      return refresh();
    },
    /** Shows a change at once; the next server answer replaces it. */
    patch(change: (current: T) => T) {
      if (value === undefined) return;
      value = change(value);
      emitters[area].emit();
    },
  };
}

/** Removes everything cached on this device, on sign-out. */
export function forgetCache() {
  forgetAllImages();
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith('velora:'))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* nothing to clear */
  }
}

export async function userId(): Promise<string | null> {
  const { data } = await db().auth.getSession();
  return data.session?.user.id ?? null;
}

export async function requireUser(): Promise<string> {
  const id = await userId();
  if (!id) throw new Error('You are signed out.');
  return id;
}

/** Throws the server's message, otherwise returns the data. */
export function unwrap<R extends { data: unknown; error: { message: string } | null }>(res: R): R['data'] {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export const ms = (iso: string | null | undefined) => (iso ? Date.parse(iso) : 0);

export function uuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 3) | 8).toString(16);
  });
}

const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', m4a: 'audio/mp4', mp4: 'video/mp4', webm: 'audio/webm', mov: 'video/quicktime' };

/** Uploads a local file into `bucket/folder/` and returns its path. */
export async function upload(bucket: string, folder: string, uri: string, fallbackExt: string, keepExt = false): Promise<string> {
  const file = await readFile(uri);
  const match = /\.([a-z0-9]{2,4})(?:\?|$)/i.exec(uri);
  const named = match && TYPES[match[1].toLowerCase()] ? match[1].toLowerCase() : undefined;
  // Trust the file's own type over the name: browser blob URLs have no extension.
  const known = file.type ? Object.keys(TYPES).find((k) => TYPES[k] === file.type) : undefined;
  const ext = keepExt ? fallbackExt : (known ?? named ?? fallbackExt);
  const path = `${folder}/${uuid()}.${ext}`;
  unwrap(await db().storage.from(bucket).upload(path, file.data, { contentType: file.type ?? TYPES[ext] ?? 'application/octet-stream' }));
  return path;
}

const signed = new Map<string, { url: string; until: number }>();

/** Signed URLs for private files, cached so a message keeps a stable URI. */
export async function signedUrls(bucket: string, paths: string[]): Promise<Map<string, string>> {
  const now = Date.now();
  const missing = paths.filter((p) => !((signed.get(`${bucket}/${p}`)?.until ?? 0) > now));
  if (missing.length) {
    const rows = unwrap(await db().storage.from(bucket).createSignedUrls(missing, 86_400)) ?? [];
    for (const r of rows) if (r.path && r.signedUrl) signed.set(`${bucket}/${r.path}`, { url: r.signedUrl, until: now + 82_800_000 });
  }
  return new Map(paths.flatMap((p) => {
    const hit = signed.get(`${bucket}/${p}`);
    return hit ? [[p, hit.url] as [string, string]] : [];
  }));
}

export function forgetSignedUrls() {
  signed.clear();
}
