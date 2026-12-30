import React, { useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Platform, ScrollView, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { pickImage } from '@/components/AttachmentPicker';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { shrinkImage } from '@/lib/media';
import { createFilter } from '@/services/supabase/extras';
import { useTheme } from '@/theme/ThemeProvider';
import { notify } from '@/utils/notify';

const STAGE = 300;
const FACE = 150; // width of the drawn face; placement is saved in these units

/** Where the camera will find a face. */
function FaceGuide({ color }: { color: string }) {
  const line = { position: 'absolute', borderColor: color } as const;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: (STAGE - FACE) / 2, top: (STAGE - 200) / 2, width: FACE, height: 200 }}>
      <View style={[line, { width: FACE, height: 200, borderRadius: 75, borderWidth: 2 }]} />
      {[34, 92].map((left) => (
        <View key={left} style={[line, { left, top: 76, width: 24, height: 14, borderRadius: 12, borderWidth: 2 }]} />
      ))}
      <View style={[line, { left: 70, top: 92, width: 10, height: 34, borderBottomWidth: 2, borderLeftWidth: 2 }]} />
      <View style={[line, { left: 48, top: 146, width: 54, height: 18, borderBottomWidth: 2, borderRadius: 16 }]} />
    </View>
  );
}

export default function NewFilter() {
  const { colors } = useTheme();
  const router = useRouter();
  const [name, setName] = useState('');
  const [image, setImage] = useState<{ uri: string; ratio: number } | null>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [width, setWidth] = useState(FACE);
  const [busy, setBusy] = useState(false);
  const start = useRef({ x: 0, y: 0 });
  const latest = useRef(offset);
  const pan = useMemo(
    () =>
      // eslint-disable-next-line react-hooks/refs
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          start.current = latest.current;
        },
        onPanResponderMove: (_e, g) => {
          latest.current = { x: start.current.x + g.dx, y: start.current.y + g.dy };
          setOffset(latest.current);
        },
      }),
    [],
  );

  if (Platform.OS !== 'web') {
    return (
      <Screen>
        <AppHeader title="New filter" back />
        <AppText align="center" tone="secondary" style={{ padding: 32 }}>
          Filters are made on the VELORA website. They appear here once saved.
        </AppText>
      </Screen>
    );
  }

  const choose = async () => {
    const picked = await pickImage('library');
    if (!picked) return;
    const uri = await shrinkImage(picked, 800, 'png');
    Image.getSize(uri, (w, h) => setImage({ uri, ratio: h / w }));
  };
  const save = async () => {
    if (!image) return;
    setBusy(true);
    try {
      await createFilter({ name, imageUri: image.uri, offsetX: offset.x / FACE, offsetY: offset.y / FACE, width: width / FACE });
      router.back();
    } catch (e) {
      notify('Couldn’t save the filter', e instanceof Error ? e.message : 'Please try again.');
      setBusy(false);
    }
  };
  const height = width * (image?.ratio ?? 1);
  const resize = (by: number) => setWidth((w) => Math.min(STAGE * 1.5, Math.max(30, w * by)));

  return (
    <Screen>
      <AppHeader title="New filter" back />
      <ScrollView contentContainerStyle={{ alignItems: 'center', gap: 16, padding: 20 }}>
        <AppText tone="secondary" align="center">
          Upload a picture with a see-through background, then drag it to where it should sit on a face. Everyone on VELORA can use it.
        </AppText>
        <View style={{ width: STAGE, height: STAGE, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.surfaceAlt }}>
          <FaceGuide color={colors.textTertiary} />
          {image ? (
            <View {...pan.panHandlers} style={[{ position: 'absolute', left: STAGE / 2 + offset.x - width / 2, top: STAGE / 2 + offset.y - height / 2, width, height }, { cursor: 'move', touchAction: 'none' } as object]}>
              <Image source={{ uri: image.uri }} style={{ width, height }} accessibilityLabel="Your filter. Drag to position it." />
            </View>
          ) : null}
        </View>
        {image ? (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button title="Smaller" variant="secondary" onPress={() => resize(1 / 1.1)} style={{ height: 40, paddingHorizontal: 16 }} />
            <Button title="Bigger" variant="secondary" onPress={() => resize(1.1)} style={{ height: 40, paddingHorizontal: 16 }} />
          </View>
        ) : null}
        <Button title={image ? 'Choose another picture' : 'Choose picture'} variant="secondary" onPress={choose} />
        <TextInput value={name} onChangeText={setName} maxLength={40} placeholder="Filter name" placeholderTextColor={colors.textTertiary} accessibilityLabel="Filter name" style={{ width: STAGE, color: colors.text, fontSize: 16, backgroundColor: colors.surfaceAlt, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12 }} />
        <Button title={busy ? 'Saving…' : 'Save filter'} disabled={!image || !name.trim() || busy} onPress={save} />
      </ScrollView>
    </Screen>
  );
}
