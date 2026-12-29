import { db } from '@/lib/supabase';
import type { StatusAudienceMode, StatusItem } from '@/types';
import { STATUS_TTL_MS } from '@/utils/time';
import type { StatusService } from '../interfaces';
import { emitters, invalidate, ms, requireUser, signedUrls, unwrap, upload, userId, versions } from './core';

interface Row {
  id: string;
  author_id: string;
  kind: StatusItem['kind'];
  body: string | null;
  background: string | null;
  media_path: string | null;
  audience_mode: StatusAudienceMode;
  audience_ids: string[];
  created_at: string;
  status_views?: { viewer_id: string }[];
}

let cache: { version: number; items: Promise<StatusItem[]> } | undefined;

async function load(): Promise<StatusItem[]> {
  if (!(await userId())) return [];
  const since = new Date(Date.now() - STATUS_TTL_MS).toISOString();
  const rows = (unwrap(await db().from('statuses').select('*, status_views(viewer_id)').gt('created_at', since).order('created_at')) ?? []) as Row[];
  const urls = await signedUrls('status-media', rows.flatMap((r) => (r.media_path ? [r.media_path] : [])));
  return rows.map((r) => toItem(r, r.media_path ? urls.get(r.media_path) : undefined));
}

function toItem(r: Row, mediaUri?: string): StatusItem {
  return {
    id: r.id,
    authorId: r.author_id,
    kind: r.kind,
    text: r.body ?? undefined,
    background: r.background ?? undefined,
    mediaUri,
    createdAt: ms(r.created_at),
    viewerIds: r.status_views?.map((v) => v.viewer_id) ?? [],
    audience: { mode: r.audience_mode, userIds: r.audience_ids },
  };
}

export const supabaseStatus: StatusService = {
  async getStatuses() {
    if (cache?.version !== versions.status) {
      const entry = { version: versions.status, items: load() };
      entry.items.catch(() => {
        if (cache === entry) cache = undefined;
      });
      cache = entry;
    }
    return cache.items;
  },
  async createStatus(input) {
    const me = await requireUser();
    const path = input.mediaUri ? await upload('status-media', me, input.mediaUri, input.kind === 'video' ? 'mp4' : 'jpg') : null;
    const row = unwrap(
      await db()
        .from('statuses')
        .insert({ kind: input.kind, body: input.text ?? null, background: input.background ?? null, media_path: path, audience_mode: input.audience.mode, audience_ids: input.audience.userIds })
        .select()
        .single(),
    ) as Row;
    invalidate('status');
    return toItem(row, input.mediaUri);
  },
  async markViewed(statusId) {
    const me = await requireUser();
    const item = (await this.getStatuses()).find((s) => s.id === statusId);
    if (!item || item.authorId === me || item.viewerIds.includes(me)) return;
    unwrap(await db().from('status_views').upsert({ status_id: statusId, viewer_id: me }, { ignoreDuplicates: true }));
    invalidate('status');
  },
  async deleteStatus(statusId) {
    const row = unwrap(await db().from('statuses').select('media_path').eq('id', statusId).maybeSingle());
    unwrap(await db().from('statuses').delete().eq('id', statusId));
    if (row?.media_path) await db().storage.from('status-media').remove([row.media_path]);
    invalidate('status');
  },
  subscribe: emitters.status.subscribe,
};
