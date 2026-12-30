/** Custom contact names, the sticker tray and camera filters. */
import { db } from '@/lib/supabase';
import { cached, emitters, invalidate, requireUser, unwrap, upload, userId } from './core';

/** An empty name goes back to the person's own. */
export async function setNickname(contactId: string, nickname: string) {
  const me = await requireUser();
  const value = nickname.trim().slice(0, 60) || null;
  const updated = unwrap(await db().from('contacts').update({ nickname: value }).eq('owner_id', me).eq('contact_id', contactId).select('contact_id'));
  if (!updated?.length && value) unwrap(await db().from('contacts').insert({ contact_id: contactId, nickname: value }));
  invalidate('profile');
}

const publicUrl = (bucket: string, path: string) => db().storage.from(bucket).getPublicUrl(path).data.publicUrl;

/** Only pictures from our own sticker storage are shown, so a message can't point phones at another server. */
export const isStickerUrl = (url: string) => url.startsWith(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/storage/v1/object/public/stickers/`);

export interface Sticker {
  id: string;
  url: string;
}
const stickerStore = cached('chat', 'stickers', async (): Promise<Sticker[]> =>
  (await userId()) ? ((unwrap(await db().from('stickers').select('id, url').order('created_at', { ascending: false })) ?? []) as Sticker[]) : [],
);
export const getStickers = () => stickerStore.get();
export const subscribeStickers = emitters.chat.subscribe;

export async function addSticker(url: string) {
  if (!isStickerUrl(url)) throw new Error('That isn’t a sticker.');
  unwrap(await db().from('stickers').upsert({ url }, { onConflict: 'owner_id,url', ignoreDuplicates: true }));
  invalidate('chat');
}

export async function createSticker(localUri: string) {
  const me = await requireUser();
  await addSticker(publicUrl('stickers', await upload('stickers', me, localUri, 'png')));
}

export async function removeSticker(id: string) {
  unwrap(await db().from('stickers').delete().eq('id', id));
  invalidate('chat');
}

export interface Filter {
  id: string;
  authorId: string;
  name: string;
  imageUrl: string;
  /** Centre of the picture relative to the middle of the face, in face widths. */
  offsetX: number;
  offsetY: number;
  width: number;
}

export async function getFilters(): Promise<Filter[]> {
  const rows = unwrap(await db().from('filters').select('*').order('created_at', { ascending: false }).limit(200)) ?? [];
  return rows.map((r) => ({ id: r.id, authorId: r.author_id, name: r.name, imageUrl: r.image_url, offsetX: r.offset_x, offsetY: r.offset_y, width: r.width }));
}

export async function createFilter(input: { name: string; imageUri: string; offsetX: number; offsetY: number; width: number }) {
  const me = await requireUser();
  const path = await upload('filters', me, input.imageUri, 'png');
  unwrap(await db().from('filters').insert({ name: input.name.trim(), image_url: publicUrl('filters', path), offset_x: input.offsetX, offset_y: input.offsetY, width: input.width }));
}

export async function deleteFilter(id: string) {
  unwrap(await db().from('filters').delete().eq('id', id));
}
