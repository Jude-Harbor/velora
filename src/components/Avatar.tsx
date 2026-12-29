import React from 'react';
import { Image, View } from 'react-native';
import { Users } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { initialsOf } from '@/utils/validation';
import { AppText } from './AppText';

interface Props {
  name: string;
  uri?: string;
  color?: string;
  size?: number;
  online?: boolean;
  group?: boolean;
}

export function Avatar({ name, uri, color, size = 48, online, group }: Props) {
  const { colors } = useTheme();
  const bg = color ?? colors.primary;
  return (
    <View style={{ width: size, height: size }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surfaceAlt }} accessibilityLabel={name} />
      ) : (
        <View
          accessibilityLabel={name}
          style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}
        >
          {group ? (
            <Users size={size * 0.46} color={color ? '#FFFFFF' : colors.onPrimary} strokeWidth={2} />
          ) : (
            <AppText weight="600" style={{ color: color ? '#FFFFFF' : colors.onPrimary, fontSize: size * 0.38, lineHeight: size * 0.46 }}>
              {initialsOf(name)}
            </AppText>
          )}
        </View>
      )}
      {online ? (
        <View
          style={{
            position: 'absolute',
            right: -1,
            bottom: -1,
            width: Math.max(10, size * 0.26),
            height: Math.max(10, size * 0.26),
            borderRadius: size,
            backgroundColor: colors.success,
            borderWidth: 2,
            borderColor: colors.background,
          }}
        />
      ) : null}
    </View>
  );
}
