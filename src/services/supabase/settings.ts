import { db } from '@/lib/supabase';
import type { AppSettings } from '@/types';
import type { SettingsService } from '../interfaces';
import { receipts } from './chat';
import { cached, emitters, invalidate, unwrap, userId } from './core';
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

const store = cached('settings', 'settings', load);
async function get() {
  const value = await store.get();
  receipts.enabled = value.readReceipts;
  presence.visible = value.onlineVisibility !== 'nobody';
  return value;
}

export const supabaseSettings: SettingsService = {
  get,
  async update(patch) {
    const id = await userId();
    if (!id) return;
    const next = { ...(await get()), ...patch };
    store.patch(() => next); // switches move at once
    unwrap(await db().from('user_settings').upsert({ user_id: id, data: next }));
    if (next.onlineVisibility === 'nobody') await db().from('profiles').update({ last_seen: null }).eq('id', id);
    invalidate('settings');
  },
  subscribe: emitters.settings.subscribe,
};
