import { db } from '@/lib/supabase';
import type { AppSettings } from '@/types';
import type { SettingsService } from '../interfaces';
import { receipts } from './chat';
import { emitters, invalidate, unwrap, userId, versions } from './core';
import { presence } from './live';

const defaults: AppSettings = {
  onlineVisibility: 'everyone',
  readReceipts: true,
  disappearingMessages: 'off',
  blockedUserIds: [],
  notifyMessages: true,
  notifyGroups: true,
  notifyCalls: true,
  messagePreviews: true,
};

let cache: { version: number; value: Promise<AppSettings> } | undefined;

async function load(): Promise<AppSettings> {
  const id = await userId();
  const base = { ...defaults };
  if (!id) return base;
  const row = unwrap(await db().from('user_settings').select('data').eq('user_id', id).maybeSingle());
  const value: AppSettings = { ...base, ...(row?.data as Partial<AppSettings> | undefined) };
  receipts.enabled = value.readReceipts;
  presence.visible = value.onlineVisibility !== 'nobody';
  return value;
}

function get() {
  if (cache?.version !== versions.settings) {
    const entry = { version: versions.settings, value: load() };
    entry.value.catch(() => {
      if (cache === entry) cache = undefined;
    });
    cache = entry;
  }
  return cache.value;
}

export const supabaseSettings: SettingsService = {
  get,
  async update(patch) {
    const id = await userId();
    if (!id) return;
    const next = { ...(await get()), ...patch };
    unwrap(await db().from('user_settings').upsert({ user_id: id, data: next }));
    if (next.onlineVisibility === 'nobody') await db().from('profiles').update({ last_seen: null }).eq('id', id);
    invalidate('settings');
  },
  subscribe: emitters.settings.subscribe,
};
