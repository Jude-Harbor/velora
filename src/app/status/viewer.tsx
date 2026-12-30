import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { cancelAnimation, Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eye, Trash2, X } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { BottomSheet } from '@/components/BottomSheet';
import { VideoView } from '@/components/MediaView';
import { useAppData } from '@/hooks/AppData';
import { services } from '@/services';
import { darkPalette } from '@/theme/tokens';
import { formatClock, statusExpiresIn } from '@/utils/time';

const DURATION = 5000;

function Bar({ state, progress }: { state: 'done' | 'active' | 'todo'; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ width: `${(state === 'done' ? 1 : state === 'active' ? progress.value : 0) * 100}%` }));
  return (
    <View style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', overflow: 'hidden' }}>
      <Animated.View style={[{ height: 3, backgroundColor: '#FFFFFF' }, style]} />
    </View>
  );
}

export default function StatusViewer() {
  const { authorId } = useLocalSearchParams<{ authorId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { statuses, users, me } = useAppData();
  const author = authorId ? users[authorId] : undefined;
  const isMine = authorId === me?.id;
  const items = useMemo(() => statuses.filter((s) => s.authorId === authorId), [statuses, authorId]);
  const [index, setIndex] = useState<number | null>(null);
  const [viewersOpen, setViewersOpen] = useState(false);
  const progress = useSharedValue(0);
  const [videoMs, setVideoMs] = useState<{ id: string; ms: number } | null>(null);
  const startIndex = useRef<number | null>(null);

  // Start at the first unseen item.
  useEffect(() => {
    if (index !== null || items.length === 0) return;
    const firstUnseen = items.findIndex((s) => !me || !s.viewerIds.includes(me.id));
    startIndex.current = firstUnseen === -1 || isMine ? 0 : firstUnseen;
    setIndex(startIndex.current);
  }, [items, index, me, isMine]);

  const current = index !== null ? items[Math.min(index, items.length - 1)] : undefined;
  const currentId = current?.id;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/chats'));
  const next = () => {
    if (index === null) return;
    if (index >= items.length - 1) close();
    else setIndex(index + 1);
  };
  const prev = () => {
    if (index === null) return;
    if (index > 0) setIndex(index - 1);
    else progress.value = 0;
  };

  useEffect(() => {
    if (!currentId || index === null) return;
    if (!isMine) services.status.markViewed(currentId);
  }, [currentId, index, isMine]);

  useEffect(() => {
    if (!currentId || viewersOpen) {
      cancelAnimation(progress);
      return;
    }
    // A video runs for its own length and advances when it ends.
    const isVideo = current?.kind === 'video';
    if (isVideo && videoMs?.id !== currentId) return;
    const duration = isVideo ? videoMs!.ms : DURATION;
    progress.value = 0;
    progress.value = withTiming(1, { duration, easing: Easing.linear });
    const t = isVideo ? undefined : setTimeout(next, duration);
    return () => {
      clearTimeout(t);
      cancelAnimation(progress);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentId, viewersOpen, videoMs]);

  // Everything expired or removed while viewing.
  useEffect(() => {
    if (index !== null && items.length === 0) close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items.length, index]);

  if (!author || !current) return <View style={{ flex: 1, backgroundColor: darkPalette.background }} />;

  const viewers = current.viewerIds.map((v) => users[v]).filter(Boolean);

  return (
    <View style={{ flex: 1, backgroundColor: current.background ?? darkPalette.background }}>
      {current.kind === 'photo' && current.mediaUri ? <Image source={{ uri: current.mediaUri }} resizeMode="cover" style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} /> : null}
      {current.kind === 'video' && current.mediaUri ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: '#000000' }}>
          <VideoView
            key={current.id}
            uri={current.mediaUri}
            paused={viewersOpen}
            onDuration={(ms) => setVideoMs({ id: current.id, ms })}
            onEnded={next}
          />
        </View>
      ) : null}
      {current.kind === 'text' ? (
        <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', padding: 36 }}>
          <AppText variant="title" align="center" style={{ color: '#FFFFFF', fontSize: 30, lineHeight: 38 }}>
            {current.text}
          </AppText>
        </View>
      ) : null}

      <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, flexDirection: 'row' }}>
        <Pressable accessibilityLabel="Previous" style={{ flex: 1 }} onPress={prev} />
        <Pressable accessibilityLabel="Next" style={{ flex: 2 }} onPress={next} />
      </View>

      <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, gap: 12 }} pointerEvents="box-none">
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {items.map((s, i) => (
            <Bar key={s.id} progress={progress} state={i < (index ?? 0) ? 'done' : i === index ? 'active' : 'todo'} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Avatar name={author.displayName} uri={author.avatarUri} color={author.avatarColor} size={38} />
          <View style={{ flex: 1 }}>
            <AppText variant="headline" style={{ color: '#FFFFFF' }}>
              {isMine ? 'My status' : author.displayName}
            </AppText>
            <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.8)' }}>
              {formatClock(current.createdAt)} · {statusExpiresIn(current.createdAt)}
            </AppText>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={close} hitSlop={10} style={{ padding: 6 }}>
            <X size={26} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {isMine ? (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom + 16, flexDirection: 'row', justifyContent: 'center', gap: 12 }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setViewersOpen(true)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.4)', paddingHorizontal: 18, height: 44, borderRadius: 22 }}
          >
            <Eye size={18} color="#FFFFFF" />
            <AppText style={{ color: '#FFFFFF' }} weight="600">
              {viewers.length} {viewers.length === 1 ? 'viewer' : 'viewers'}
            </AppText>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Delete status"
            onPress={() => services.status.deleteStatus(current.id)}
            style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }}
          >
            <Trash2 size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      ) : null}

      <BottomSheet visible={viewersOpen} onClose={() => setViewersOpen(false)}>
        <AppText variant="headline" style={{ paddingHorizontal: 4, marginBottom: 10 }}>
          Viewed by {viewers.length}
        </AppText>
        {viewers.length === 0 ? (
          <AppText tone="secondary" style={{ padding: 8, paddingBottom: 20 }}>
            No one has viewed this status yet.
          </AppText>
        ) : (
          viewers.map((v) => (
            <View key={v.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
              <Avatar name={v.displayName} uri={v.avatarUri} color={v.avatarColor} size={40} />
              <AppText variant="headline">{v.displayName}</AppText>
            </View>
          ))
        )}
      </BottomSheet>
    </View>
  );
}
