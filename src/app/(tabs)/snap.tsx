import React, { useCallback, useRef, useState } from 'react';
import { Image, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { useFocusEffect, useIsFocused, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CirclePlus, Download, Plus, Search, Send, SwitchCamera, X } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { ConfirmationSheet } from '@/components/ConfirmationSheet';
import { CameraEvent, CameraHandle, FilterCamera } from '@/components/FilterCamera';
import { ForwardSheet } from '@/components/ForwardSheet';
import { Screen } from '@/components/Screen';
import { useAppData } from '@/hooks/AppData';
import { saveImage } from '@/lib/media';
import { photoFile } from '@/lib/photoFile';
import { services } from '@/services';
import { deleteFilter, Filter, getFilters } from '@/services/supabase/extras';
import { BUILT_IN_FILTERS } from '@/snap/builtInFilters';
import { useTheme } from '@/theme/ThemeProvider';
import { notify } from '@/utils/notify';

export default function SnapScreen() {
  const { colors } = useTheme();
  const { me } = useAppData();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const focused = useIsFocused();
  const camera = useRef<CameraHandle>(null);
  const [filters, setFilters] = useState<Filter[]>([]);
  const [chosen, setChosen] = useState<Filter | null>(null);
  const [query, setQuery] = useState('');
  const [photo, setPhoto] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removing, setRemoving] = useState<Filter | null>(null);
  const [tracking, setTracking] = useState(false);
  const [noFace, setNoFace] = useState(false);
  const [posting, setPosting] = useState(false);
  // Changing this restarts the camera.
  const [attempt, setAttempt] = useState(0);

  const load = useCallback(() => {
    getFilters().then(setFilters).catch(() => {});
  }, []);
  useFocusEffect(load);

  const onEvent = useCallback((e: CameraEvent) => {
    if (e.ready) {
      setError(null);
      setTracking(false);
    }
    if (e.tracking) setTracking(true);
    if (e.face !== undefined) setNoFace(!e.face);
    if (e.error) setError(e.error);
    if (e.photo) photoFile(e.photo).then(setPhoto).catch(() => notify('Couldn’t take the photo', 'Please try again.'));
  }, []);
  const shown = [...BUILT_IN_FILTERS, ...filters].filter((f) => f.name.toLowerCase().includes(query.trim().toLowerCase()));
  const hint = error ?? (chosen && !tracking ? 'Loading filters…' : chosen && noFace ? 'Point the camera at a face' : null);
  const retry = () => {
    setError(null);
    setTracking(false);
    setAttempt((n) => n + 1);
  };
  const postStatus = () => {
    if (!photo || posting) return;
    setPosting(true);
    services.status
      .createStatus({ kind: 'photo', mediaUri: photo, audience: { mode: 'all', userIds: [] } })
      .then(() => {
        setPhoto(null);
        notify('Posted', 'Your photo is on your status for 24 hours.');
      })
      .catch(() => notify('Couldn’t post', 'Check your connection and try again.'))
      .finally(() => setPosting(false));
  };
  const circle = { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)' } as const;

  return (
    <Screen edges={[]} style={{ backgroundColor: '#000' }}>
      <View style={{ flex: 1 }}>
        {photo ? (
          <Image source={{ uri: photo }} resizeMode="contain" style={{ flex: 1 }} accessibilityLabel="Your photo" />
        ) : focused ? (
          // Only running while this tab is open, so the camera light goes off elsewhere.
          <FilterCamera key={attempt} ref={camera} filter={chosen} onEvent={onEvent} />
        ) : null}
      </View>

      {!photo ? (
        <View style={{ position: 'absolute', top: insets.top + 10, left: 12, right: 12, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 20, paddingHorizontal: 14 }}>
              <Search size={17} color="#FFFFFF" />
              <TextInput value={query} onChangeText={setQuery} placeholder="Search filters" placeholderTextColor="rgba(255,255,255,0.6)" accessibilityLabel="Search filters" style={[{ flex: 1, color: '#FFFFFF', fontSize: 16, paddingVertical: 9 }, Platform.select({ web: { outlineStyle: 'none' } as object })]} />
            </View>
            {Platform.OS === 'web' ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Create a filter" onPress={() => router.push('/filters/new')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 20, paddingHorizontal: 14, backgroundColor: colors.primary }}>
                <Plus size={17} color={colors.onPrimary} />
                <AppText variant="callout" weight="700" style={{ color: colors.onPrimary }}>
                  Create
                </AppText>
              </Pressable>
            ) : null}
          </View>
          {hint ? (
            <Pressable accessibilityRole={error ? 'button' : 'text'} disabled={!error} onPress={retry}>
              <AppText variant="caption" align="center" style={{ color: '#FFFFFF', backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 12, padding: 8 }}>
                {error ? `${error} Tap to retry.` : hint}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <View style={{ paddingBottom: 14, paddingTop: 10, gap: 12 }}>
        {photo ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 28 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="Retake" onPress={() => setPhoto(null)} style={circle}>
              <X size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Save photo" onPress={() => saveImage(photo).then(() => notify('Saved', 'The photo was saved.')).catch(() => notify('Couldn’t save', 'Please try again.'))} style={circle}>
              <Download size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Post to my status" disabled={posting} onPress={postStatus} style={[circle, { opacity: posting ? 0.4 : 1 }]}>
              <CirclePlus size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Send to a chat" onPress={() => setSending(true)} style={[circle, { backgroundColor: colors.primary }]}>
              <Send size={22} color={colors.onPrimary} />
            </Pressable>
          </View>
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, gap: 12 }}>
              {[null, ...shown].map((f) => (
                <Pressable key={f?.id ?? 'none'} accessibilityRole="button" accessibilityLabel={f ? `${f.name} filter` : 'No filter'} onPress={() => setChosen(f)} onLongPress={() => f && f.authorId === me?.id && setRemoving(f)} style={{ alignItems: 'center', width: 62, gap: 4 }}>
                  <View style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: chosen?.id === f?.id ? '#FFFFFF' : 'transparent', backgroundColor: 'rgba(255,255,255,0.14)' }}>
                    {f ? <Image source={{ uri: f.imageUrl }} resizeMode="contain" style={{ width: 40, height: 40 }} /> : <X size={20} color="#FFFFFF" />}
                  </View>
                  <AppText variant="micro" numberOfLines={1} style={{ color: '#FFFFFF' }}>
                    {f?.name ?? 'None'}
                  </AppText>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 34 }}>
              <View style={{ width: 52 }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Take photo" onPress={() => camera.current?.capture()} style={{ width: 68, height: 68, borderRadius: 34, borderWidth: 4, borderColor: '#FFFFFF', backgroundColor: 'rgba(255,255,255,0.25)' }} />
              <Pressable accessibilityRole="button" accessibilityLabel="Switch camera" onPress={() => camera.current?.flip()} style={circle}>
                <SwitchCamera size={23} color="#FFFFFF" />
              </Pressable>
            </View>
          </>
        )}
      </View>

      <ForwardSheet
        visible={sending}
        currentId=""
        onClose={() => setSending(false)}
        onPick={(target, title) => {
          if (photo) services.chat.sendMessage(target.id, { kind: 'image', imageUri: photo });
          setSending(false);
          setPhoto(null);
          notify('Sent', `Your photo is on its way to ${title}.`);
        }}
      />
      <ConfirmationSheet
        visible={!!removing}
        title={`Delete “${removing?.name}”?`}
        message="It disappears for everyone."
        confirmLabel="Delete"
        destructive
        onCancel={() => setRemoving(null)}
        onConfirm={() => {
          if (removing) deleteFilter(removing.id).then(load).catch(() => notify('Couldn’t delete', 'Please try again.'));
          if (chosen?.id === removing?.id) setChosen(null);
          setRemoving(null);
        }}
      />
    </Screen>
  );
}
