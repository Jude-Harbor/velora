import { db } from '@/lib/supabase';
import { userId } from './core';

export type SignalKind = 'typing' | 'typing-stop' | 'offer' | 'answer' | 'ice' | 'hangup' | 'busy' | 'answered-elsewhere';

export interface Signal {
  id: number;
  /** Set by the database, so it can be trusted. */
  sender_id: string;
  recipient_id: string;
  kind: SignalKind;
  payload: Record<string, any>;
  created_at: string;
}

const handlers = new Set<(s: Signal) => void>();
export function onSignal(handler: (s: Signal) => void) {
  handlers.add(handler);
  return () => handlers.delete(handler);
}

export async function sendSignal(recipient: string, kind: SignalKind, payload: Record<string, unknown> = {}) {
  const { error } = await db().from('signals').insert({ recipient_id: recipient, kind, payload });
  if (error) throw new Error(error.message);
}

let channel: ReturnType<ReturnType<typeof db>['channel']> | undefined;

/** (Re)subscribes to signals addressed to whoever is signed in. */
export async function connectSignals() {
  if (channel) await db().removeChannel(channel);
  channel = undefined;
  const me = await userId();
  if (!me) return;
  channel = db()
    .channel(`signals-${me}`)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'signals', filter: `recipient_id=eq.${me}` }, ({ new: row }) => {
      handlers.forEach((h) => h(row as Signal));
    })
    .subscribe();
}
