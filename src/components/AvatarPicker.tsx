import React from 'react';
import { Pressable, View } from 'react-native';
import { Camera } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { Avatar } from './Avatar';
import { pickImage } from './AttachmentPicker';

interface Props {
  name: string;
  uri?: string;
  color?: string;
  size?: number;
  group?: boolean;
  onChange: (uri: string) => void;
}

export function AvatarPicker({ name, uri, color, size = 104, group, onChange }: Props) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 10 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose picture"
        onPress={async () => {
          const picked = await pickImage('library', { allowsEditing: true, aspect: [1, 1] });
          if (picked) onChange(picked);
        }}
      >
        <Avatar name={name || '?'} uri={uri} color={color} size={size} group={group} />
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: 34,
            height: 34,
            borderRadius: 17,
            backgroundColor: colors.primary,
            borderWidth: 3,
            borderColor: colors.background,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Camera size={16} color={colors.onPrimary} />
        </View>
      </Pressable>
      <AppText variant="callout" tone="accent" weight="600">
        {uri ? 'Change picture' : 'Add picture'}
      </AppText>
    </View>
  );
}
