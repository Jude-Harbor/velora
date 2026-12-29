import { useMemo } from 'react';
import type { StatusItem, User } from '@/types';
import { useAppData } from './AppData';

export interface StatusGroup {
  author: User;
  items: StatusItem[];
  unseen: boolean;
  latest: number;
}

/** Active (<24h) statuses grouped per author, split into my own and everyone else's. */
export function useStatusGroups() {
  const { statuses, users, me, settings } = useAppData();
  return useMemo(() => {
    const blocked = settings?.blockedUserIds ?? [];
    const byAuthor = new Map<string, StatusItem[]>();
    statuses.forEach((s) => {
      if (blocked.includes(s.authorId)) return;
      byAuthor.set(s.authorId, [...(byAuthor.get(s.authorId) ?? []), s]);
    });
    const groups: StatusGroup[] = [];
    byAuthor.forEach((items, id) => {
      const author = users[id];
      if (!author) return;
      groups.push({
        author,
        items,
        unseen: me ? items.some((i) => !i.viewerIds.includes(me.id)) : false,
        latest: Math.max(...items.map((i) => i.createdAt)),
      });
    });
    const mine = groups.find((g) => g.author.id === me?.id)?.items ?? [];
    const others = groups.filter((g) => g.author.id !== me?.id).sort((a, b) => Number(b.unseen) - Number(a.unseen) || b.latest - a.latest);
    return { mine, others };
  }, [statuses, users, me, settings]);
}
