import React from 'react';
import { Pressable, View } from 'react-native';
import { notify } from '@/utils/notify';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { Camera, FileText, Image as ImageIcon } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';

interface Props {
  visible: boolean;
  onClose: () => void;
  onPicked: (uri: string) => void;
  onFile?: (file: { uri: string; name: string; size?: number }) => void;
}

export async function pickImage(source: 'library' | 'camera', opts: { allowsEditing?: boolean; aspect?: [number, number] } = {}) {
  try {
    if (source === 'camera') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        notify('Camera access needed', 'Allow camera access in system settings to take a photo.');
        return null;
      }
    }
    const result =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync({ quality: 0.8, ...opts })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, ...opts });
    return result.canceled ? null : result.assets[0]?.uri ?? null;
  } catch {
    notify('Something went wrong', 'We couldn’t open that. Please try again.');
    return null;
  }
}

const MAX_FILE = 25 * 1024 * 1024;

function Option({ icon, label, onPress }: { icon: React.ReactNode; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
  <Pressable accessibilityRole="button" onPress={onPress} style={{ flex: 1, alignItems: 'center', gap: 8, paddingVertical: 16, borderRadius: 18, backgroundColor: colors.surfaceAlt }}>
    {icon}
    <AppText variant="callout" weight="500">
      {label}
    </AppText>
  </Pressable>
);
}

export function AttachmentPicker({ visible, onClose, onPicked, onFile }: Props) {
  const { colors } = useTheme();
  const choose = async (source: 'library' | 'camera') => {
    onClose();
    // Let the sheet finish closing before the system picker takes over.
    await new Promise((r) => setTimeout(r, 200));
    const uri = await pickImage(source);
    if (uri) onPicked(uri);
  };
  const chooseFile = async () => {
    onClose();
    // Opened straight from the tap: browsers refuse a file dialog after a delay.
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true }).catch(() => null);
    const file = result && !result.canceled ? result.assets[0] : undefined;
    if (!file) return;
    if ((file.size ?? 0) > MAX_FILE) notify('File too large', 'Files can be up to 25 MB.');
    else onFile?.({ uri: file.uri, name: file.name, size: file.size });
  };
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <AppText variant="headline" style={{ marginBottom: 14, paddingHorizontal: 4 }}>
        Attach
      </AppText>
      <View style={{ flexDirection: 'row', gap: 12, paddingBottom: 8 }}>
        <Option icon={<ImageIcon size={26} color={colors.primary} />} label="Photo library" onPress={() => choose('library')} />
        {onFile ? <Option icon={<FileText size={22} color={colors.primary} />} label="File" onPress={chooseFile} /> : null}
        <Option icon={<Camera size={26} color={colors.primary} />} label="Camera" onPress={() => choose('camera')} />
      </View>
    </BottomSheet>
  );
}
