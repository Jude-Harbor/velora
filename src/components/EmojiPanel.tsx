import React, { useEffect, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { pickImage } from './AttachmentPicker';
import { shrinkImage } from '@/lib/media';
import { createSticker, getStickers, removeSticker, Sticker, subscribeStickers } from '@/services/supabase/extras';
import { useTheme } from '@/theme/ThemeProvider';
import { EMOJI_GROUPS } from '@/utils/emojis';
import { notify } from '@/utils/notify';
import { AppText } from './AppText';

interface Props {
  onEmoji: (emoji: string) => void;
  onSticker: (url: string) => void;
}

const HEIGHT = 280;

function Tab({ label, active, onPress, accessibilityLabel }: { label: string; active: boolean; onPress: () => void; accessibilityLabel: string }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="tab" accessibilityLabel={accessibilityLabel} accessibilityState={{ selected: active }} onPress={onPress} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 14, backgroundColor: active ? colors.surfaceAlt : 'transparent' }}>
      <AppText variant="callout">{label}</AppText>
    </Pressable>
  );
}

function StickerTray({ onSticker }: Pick<Props, 'onSticker'>) {
  const { colors } = useTheme();
  const [stickers, setStickers] = useState<Sticker[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    const load = () => getStickers().then((s) => active && setStickers(s)).catch(() => {});
    load();
    const stop = subscribeStickers(load);
    return () => {
      active = false;
      stop();
    };
  }, []);

  const make = async () => {
    const uri = await pickImage('library', { allowsEditing: true, aspect: [1, 1] });
    if (!uri) return;
    setBusy(true);
    try {
      await createSticker(await shrinkImage(uri, 512, 'png'));
    } catch (e) {
      notify('Couldn’t make the sticker', e instanceof Error ? e.message : 'Please try again.');
    }
    setBusy(false);
  };

  return (
    <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, padding: 12 }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Make a sticker from a photo" disabled={busy} onPress={make} style={{ width: 76, height: 76, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceAlt, opacity: busy ? 0.4 : 1 }}>
        <Plus size={26} color={colors.textSecondary} />
      </Pressable>
      {stickers.map((s) => (
        <Pressable key={s.id} accessibilityRole="imagebutton" accessibilityLabel="Send sticker. Hold to remove." onPress={() => onSticker(s.url)} onLongPress={() => removeSticker(s.id).catch(() => {})}>
          <Image source={{ uri: s.url }} resizeMode="contain" style={{ width: 76, height: 76 }} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** Emoji keyboard with a sticker tab, shown under the message box. */
export function EmojiPanel({ onEmoji, onSticker }: Props) {
  const [tab, setTab] = useState(0);
  const stickers = tab === EMOJI_GROUPS.length;
  return (
    <View style={{ height: HEIGHT }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, flexShrink: 0, height: 44 }} contentContainerStyle={{ paddingHorizontal: 8, gap: 2, alignItems: 'center' }}>
        {EMOJI_GROUPS.map((g, i) => (
          <Tab key={g.label} label={g.icon} accessibilityLabel={g.label} active={tab === i} onPress={() => setTab(i)} />
        ))}
        <Tab label="Stickers" accessibilityLabel="Stickers" active={stickers} onPress={() => setTab(EMOJI_GROUPS.length)} />
      </ScrollView>
      {stickers ? (
        <StickerTray onSticker={onSticker} />
      ) : (
        <FlatList
          key="emoji"
          data={EMOJI_GROUPS[tab].emojis}
          numColumns={8}
          keyExtractor={(e) => e}
          keyboardShouldPersistTaps="always"
          renderItem={({ item }) => (
            <Pressable accessibilityRole="button" accessibilityLabel={item} onPress={() => onEmoji(item)} style={{ width: '12.5%', alignItems: 'center', paddingVertical: 6 }}>
              <AppText style={{ fontSize: 28, lineHeight: 36 }}>{item}</AppText>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}
