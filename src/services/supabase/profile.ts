import { db } from '@/lib/supabase';
import type { Profile, User } from '@/types';
import type { ProfileService } from '../interfaces';
import { cached, emitters, invalidate, ms, requireUser, unwrap, upload } from './core';

const COLORS = ['#E3799A', '#4FA3A5', '#E3A15D', '#7B6FD6', '#5FB57A', '#C46A6A', '#4D8FD1', '#B66BC9'];
const ONLINE_MS = 90_000;

interface Row {
  id: string;
  display_name: string;
  username: string | null;
  about: string;
  avatar_url: string | null;
  last_seen: string | null;
}

function toUser(r: Row): User {
  const seen = ms(r.last_seen) || undefined;
  return {
    id: r.id,
    displayName: r.display_name || r.username || 'New user',
    username: r.username ?? '',
    about: r.about,
    avatarUri: r.avatar_url ?? undefined,
    avatarColor: COLORS[parseInt(r.id.slice(0, 2), 16) % COLORS.length],
    lastSeen: seen,
    online: !!seen && Date.now() - seen < ONLINE_MS,
  };
}

async function load() {
  const { data } = await db().auth.getSession();
  const session = data.session;
  const blank: Profile = { id: '', displayName: '', username: '', about: '', email: '' };
  if (!session) return { me: blank, others: [] as User[] };
  // Row level security limits this to me, my contacts and people in my conversations.
  const rows = (unwrap(await db().from('profiles').select('*')) ?? []) as Row[];
  const mine = rows.find((r) => r.id === session.user.id);
  const me: Profile = mine ? { ...toUser(mine), displayName: mine.display_name, email: session.user.email ?? '' } : { ...blank, id: session.user.id };
  // My own names for people replace theirs everywhere. (Missing until the database update is run.)
  const { data: named } = await db().from('contacts').select('contact_id, nickname');
  const nicknames = new Map((named ?? []).map((c) => [c.contact_id, c.nickname as string | null]));
  const others = rows.filter((r) => r.id !== session.user.id).map((r) => {
    const user = toUser(r);
    const nickname = nicknames.get(r.id);
    return nickname ? { ...user, displayName: nickname } : user;
  });
  return { me, others };
}

const store = cached('profile', 'profiles', load);

export const supabaseProfile: ProfileService = {
  async getMe() {
    return (await store.get()).me;
  },
  async getContacts() {
    return (await store.get()).others;
  },
  async updateMe(patch) {
    const id = await requireUser();
    const row: Record<string, string | null> = {};
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.username !== undefined) row.username = patch.username;
    if (patch.about !== undefined) row.about = patch.about;
    if ('avatarUri' in patch) {
      const uri = patch.avatarUri;
      if (!uri) row.avatar_url = null;
      else if (!uri.includes('/storage/v1/object/public/avatars/')) {
        const path = await upload('avatars', id, uri, 'jpg');
        row.avatar_url = db().storage.from('avatars').getPublicUrl(path).data.publicUrl;
      }
    }
    if (Object.keys(row).length) unwrap(await db().from('profiles').update(row).eq('id', id));
    invalidate('profile');
    return (await store.fresh()).me;
  },
  async isUsernameAvailable(username) {
    return !!unwrap(await db().rpc('username_available', { candidate: username }));
  },
  async addContact(username) {
    const row = unwrap(await db().rpc('add_contact', { candidate: username })) as Row;
    invalidate('profile');
    return toUser(row);
  },
  subscribe: emitters.profile.subscribe,
};
