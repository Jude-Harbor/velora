import React from 'react';
import { Pressable, View } from 'react-native';
import { Plus } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { Avatar } from './Avatar';
import { AppText } from './AppText';

interface Props {
  name: string;
  uri?: string;
  color?: string;
  size?: number;
  /** none: no ring; unseen: highlighted; seen: muted */
  state: 'none' | 'unseen' | 'seen';
  label?: string;
  showAdd?: boolean;
  onPress?: () => void;
}

export function StatusRing({ name, uri, color, size = 56, state, label, showAdd, onPress }: Props) {
  const { colors } = useTheme();
  const ring = state === 'unseen' ? colors.primary : state === 'seen' ? colors.textTertiary : 'transparent';
  const outer = size + 10;
  const body = (
    <View style={{ width: outer, height: outer }}>
      <View
        style={{
          width: outer,
          height: outer,
          borderRadius: outer / 2,
          borderWidth: state === 'none' ? 0 : 2.5,
          borderColor: ring,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Avatar name={name} uri={uri} color={color} size={size - (state === 'none' ? 0 : 2)} />
      </View>
      {showAdd ? (
        <View
          style={{
            position: 'absolute',
            right: 0,
            bottom: 0,
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: colors.primary,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2,
            borderColor: colors.background,
          }}
        >
          <Plus size={13} color={colors.onPrimary} strokeWidth={3} />
        </View>
      ) : null}
    </View>
  );
  if (!label) return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${name} status`} onPress={onPress}>{body}</Pressable> : body;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${name} status, ${state === 'unseen' ? 'new' : 'viewed'}`} onPress={onPress} style={{ alignItems: 'center', gap: 6, width: outer + 8 }}>
      {body}
      <AppText variant="caption" tone="secondary" numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}
