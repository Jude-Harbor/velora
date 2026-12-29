import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { services } from '@/services';
import type { AppSettings, ConversationSummary, ID, Message, Profile, StatusItem, User } from '@/types';

interface AppData {
  ready: boolean;
  error: string | null;
  me: Profile | null;
  users: Record<ID, User>;
  contacts: User[];
  conversations: ConversationSummary[];
  statuses: StatusItem[];
  settings: AppSettings | null;
  reload: () => void;
}

const Ctx = createContext<AppData | null>(null);

export function AppDataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AppData, 'reload' | 'users'>>({
    ready: false,
    error: null,
    me: null,
    contacts: [],
    conversations: [],
    statuses: [],
    settings: null,
  });

  const load = useCallback(async () => {
    try {
      const [me, contacts, conversations, statuses, settings] = await Promise.all([
        services.profile.getMe(),
        services.profile.getContacts(),
        services.chat.getConversations(),
        services.status.getStatuses(),
        services.settings.get(),
      ]);
      setState({ ready: true, error: null, me, contacts, conversations, statuses, settings });
    } catch (e) {
      setState((s) => ({ ...s, ready: true, error: e instanceof Error ? e.message : 'Something went wrong.' }));
    }
  }, []);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, ready: false, error: null }));
    load();
  }, [load]);

  useEffect(() => {
    load();
    const unsubs = [
      services.profile.subscribe(load),
      services.chat.subscribe(load),
      services.status.subscribe(load),
      services.settings.subscribe(load),
    ];
    return () => unsubs.forEach((u) => u());
  }, [load]);

  const value = useMemo<AppData>(() => {
    const users: Record<ID, User> = {};
    state.contacts.forEach((c) => (users[c.id] = c));
    if (state.me) users[state.me.id] = state.me;
    return { ...state, users, reload };
  }, [state, reload]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAppData(): AppData {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppData must be used inside AppDataProvider');
  return v;
}

export function useConversation(id: ID | undefined) {
  const { conversations } = useAppData();
  return conversations.find((c) => c.id === id);
}

/** Messages for one conversation; refreshes whenever the chat service emits. */
export function useMessages(conversationId: ID | undefined) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!conversationId) return;
    let active = true;
    const load = () =>
      services.chat.getMessages(conversationId).then((m) => {
        if (active) {
          setMessages(m);
          setLoading(false);
        }
      });
    load();
    const unsub = services.chat.subscribe(load);
    return () => {
      active = false;
      unsub();
    };
  }, [conversationId]);

  return { messages, loading };
}

export function conversationTitle(
  c: { type: 'direct' | 'group'; name?: string; memberIds: ID[] },
  users: Record<ID, User>,
  meId?: ID,
) {
  if (c.type === 'group') return c.name ?? 'Group';
  const other = c.memberIds.find((m) => m !== meId);
  return (other && users[other]?.displayName) || 'Unknown';
}

export function otherUser(c: { memberIds: ID[] }, users: Record<ID, User>, meId?: ID): User | undefined {
  const other = c.memberIds.find((m) => m !== meId);
  return other ? users[other] : undefined;
}
