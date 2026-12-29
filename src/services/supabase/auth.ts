import { db } from '@/lib/supabase';
import type { AuthService } from '../interfaces';
import { requireUser, unwrap, userId } from './core';

async function profileComplete(id: string) {
  const row = unwrap(await db().from('profiles').select('display_name, username').eq('id', id).maybeSingle());
  return !!row?.display_name && !!row?.username;
}

export const supabaseAuth: AuthService = {
  async signUp(email, password) {
    const data = unwrap(await db().auth.signUp({ email, password }));
    return { needsConfirmation: !data.session };
  },
  async signIn(email, password) {
    const data = unwrap(await db().auth.signInWithPassword({ email, password }));
    return { isNewUser: !(await profileComplete(data.user!.id)) };
  },
  async hasSession() {
    try {
      const id = await userId();
      return !!id && (await profileComplete(id));
    } catch {
      return !!(await userId()); // offline: trust the stored session
    }
  },
  async completeSignIn() {},
  async signOut() {
    unwrap({ data: null, ...(await db().auth.signOut()) });
  },
  async deleteAccount() {
    const id = await requireUser();
    // Remove my own uploads first; the database rows cascade from the account.
    for (const bucket of ['avatars', 'status-media']) {
      const files = unwrap(await db().storage.from(bucket).list(id)) ?? [];
      if (files.length) await db().storage.from(bucket).remove(files.map((f) => `${id}/${f.name}`));
    }
    const sent = unwrap(await db().from('messages').select('media_path').eq('sender_id', id).not('media_path', 'is', null)) ?? [];
    if (sent.length) await db().storage.from('chat-media').remove(sent.map((m) => m.media_path as string));
    unwrap(await db().rpc('delete_own_account'));
    await db().auth.signOut({ scope: 'local' });
  },
  async getLinkedDevices() {
    // Supabase doesn't expose other sessions to the client, so only this one is listed.
    return [{ id: 'current', name: 'This device', lastActive: Date.now(), current: true }];
  },
};
