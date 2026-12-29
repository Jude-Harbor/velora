import { db } from '@/lib/supabase';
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
export async function upload(bucket: string, folder: string, uri: string, fallbackExt: string): Promise<string> {
  const file = await readFile(uri);
  const match = /\.([a-z0-9]{2,4})(?:\?|$)/i.exec(uri);
  const named = match && TYPES[match[1].toLowerCase()] ? match[1].toLowerCase() : undefined;
  // Trust the file's own type over the name: browser blob URLs have no extension.
  const known = file.type ? Object.keys(TYPES).find((k) => TYPES[k] === file.type) : undefined;
  const ext = known ?? named ?? fallbackExt;
  const path = `${folder}/${uuid()}.${ext}`;
  unwrap(await db().storage.from(bucket).upload(path, file.data, { contentType: file.type ?? TYPES[ext] }));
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
