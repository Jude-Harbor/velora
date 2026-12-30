import React, { useState } from 'react';
import { Image, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, Download, X } from 'lucide-react-native';
import { saveImage } from '@/lib/media';
import { notify } from '@/utils/notify';

/** Full-screen picture. Tap outside, the close button or Escape dismisses it. */
export function ImageViewer({ uri, onClose }: { uri: string | null; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState<string | null>(null);
  const save = () => {
    if (!uri) return;
    saveImage(uri)
      .then(() => setSaved(uri))
      .catch((e) => notify('Couldn’t save', e instanceof Error ? e.message : 'Please try again.'));
  };
  if (!uri) return null;
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onClose}>
      <View style={[{ flex: 1, backgroundColor: 'rgba(8,8,10,0.82)' }, { backdropFilter: 'blur(24px)' } as object]}>
        <Pressable accessibilityLabel="Close picture" onPress={onClose} style={{ flex: 1, padding: 24, paddingTop: insets.top + 64, paddingBottom: insets.bottom + 24 }}>
          <Image source={{ uri }} resizeMode="contain" style={{ width: '100%', height: '100%' }} accessibilityLabel="Photo, full size" />
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={saved === uri ? 'Saved' : 'Save photo'}
          onPress={save}
          style={{ position: 'absolute', top: insets.top + 14, right: 68, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' }}
        >
          {saved === uri ? <Check size={21} color="#FFFFFF" /> : <Download size={21} color="#FFFFFF" />}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          onPress={onClose}
          style={{ position: 'absolute', top: insets.top + 14, right: 16, width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.16)' }}
        >
          <X size={22} color="#FFFFFF" />
        </Pressable>
      </View>
    </Modal>
  );
}
