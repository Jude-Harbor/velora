import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

export interface NavItem {
  key: string;
  label: string;
  icon: (props: { color: string; size: number }) => React.ReactNode;
  badge?: number;
}

interface Props {
  items: NavItem[];
  activeKey: string;
  onPress: (key: string) => void;
}

export function BottomNavigation({ items, activeKey, onPress }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const glass = useGlass('bar');
  return (
    <View style={{ backgroundColor: colors.background, paddingHorizontal: 16, paddingTop: 6, paddingBottom: Math.max(insets.bottom, 12) }}>
      <View style={[glass, { flexDirection: 'row', borderRadius: 32, paddingVertical: 4, width: '100%', maxWidth: 420, alignSelf: 'center' }]}>
      {items.map((item) => {
        const active = item.key === activeKey;
        const color = active ? colors.text : colors.textTertiary;
        return (
          <Pressable
            key={item.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={item.badge ? `${item.label}, ${item.badge} unread` : item.label}
            onPress={() => onPress(item.key)}
            style={{ flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4, minHeight: 48 }}
          >
            <View>
              {item.icon({ color, size: 25 })}
              {item.badge ? (
                <View style={{ position: 'absolute', top: -3, right: -9, width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary, borderWidth: 2, borderColor: colors.background }} />
              ) : null}
            </View>
            <AppText variant="micro" weight={active ? '600' : '500'} style={{ color }}>
              {item.label}
            </AppText>
            <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: active ? colors.primary : 'transparent' }} />
          </Pressable>
        );
      })}
      </View>
    </View>
  );
}
