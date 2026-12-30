import { useEffect, useRef, useState } from 'react';
import { Pressable } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { conversationTitle, useAppData } from '@/hooks/AppData';
import { askToNotify, systemNotify } from '@/lib/notifications';
import { Activity, onActivity } from '@/services/supabase/activity';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

const WHAT = { image: 'sent a photo', voice: 'sent a voice message', file: 'sent a file', sticker: 'sent a sticker', screenshot: 'took a screenshot of the chat' } as const;
const TYPING_EVERY_MS = 60_000;

interface Banner {
  title: string;
  body: string;
  conversationId: string;
}

/** Turns what others do into a banner inside the app and a notification outside it. */
export function ActivityWatcher() {
  const data = useAppData();
  const path = usePathname();
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [banner, setBanner] = useState<Banner | null>(null);
  const typingSeen = useRef(new Map<string, number>());
  const signedIn = !!data.me?.id;

  useEffect(() => {
    if (signedIn) askToNotify().catch(() => {});
  }, [signedIn]);

  const latest = useRef({ data, path });
  useEffect(() => {
    latest.current = { data, path };
  });

  useEffect(
    () =>
      onActivity((a: Activity) => {
        const { data: d, path: at } = latest.current;
        const conversation = d.conversations.find((c) => c.id === a.conversationId);
        if (!conversation || conversation.muted) return;
        const group = conversation.type === 'group';
        const enabled = group ? d.settings?.notifyGroups : d.settings?.notifyMessages;
        if (enabled === false) return;
        if (a.type === 'typing') {
          const last = typingSeen.current.get(a.conversationId) ?? 0;
          if (Date.now() - last < TYPING_EVERY_MS) return;
          typingSeen.current.set(a.conversationId, Date.now());
        }
        const who = d.users[a.fromId]?.displayName ?? 'Someone';
        const mentioned = a.type === 'message' && !!d.me?.username && new RegExp(`@${d.me.username}\\b`, 'i').test(a.text);
        let body =
          a.type === 'typing' ? 'is typing…' : a.type === 'reaction' ? `reacted ${a.emoji} to your message` : a.kind !== 'text' ? WHAT[a.kind] : mentioned ? `mentioned you: ${a.text}` : a.text;
        if (a.type === 'message' && a.kind === 'text' && !mentioned && d.settings?.messagePreviews === false) body = 'sent a message';
        const title = group ? `${who} in ${conversationTitle(conversation, d.users, d.me?.id)}` : who;
        systemNotify(title, body);
        // No banner over the chat it is about.
        if (at !== `/chat/${a.conversationId}`) setBanner({ title, body, conversationId: a.conversationId });
      }),
    [],
  );

  useEffect(() => {
    if (!banner) return;
    const t = setTimeout(() => setBanner(null), 3500);
    return () => clearTimeout(t);
  }, [banner]);

  if (!banner) return null;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        setBanner(null);
        router.push({ pathname: '/chat/[id]', params: { id: banner.conversationId } });
      }}
      style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, zIndex: 100, elevation: 12, backgroundColor: colors.surfaceAlt, borderRadius: 18, paddingHorizontal: 16, paddingVertical: 10 }}
    >
      <AppText variant="callout" weight="700" numberOfLines={1}>
        {banner.title}
      </AppText>
      <AppText variant="caption" tone="secondary" numberOfLines={2}>
        {banner.body}
      </AppText>
    </Pressable>
  );
}
