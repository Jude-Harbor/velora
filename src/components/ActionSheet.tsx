import React from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';

export interface SheetAction {
  key: string;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  destructive?: boolean;
}

interface Props {
  visible: boolean;
  onClose: () => void;
  title?: string;
  header?: React.ReactNode;
  actions: SheetAction[];
}

export function ActionSheet({ visible, onClose, title, header, actions }: Props) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {title ? (
        <AppText variant="headline" numberOfLines={1} style={{ paddingHorizontal: 4, marginBottom: 6 }}>
          {title}
        </AppText>
      ) : null}
      {header}
      <View>
        {actions.map((a) => (
          <Pressable
            key={a.key}
            accessibilityRole="button"
            onPress={() => {
              onClose();
              a.onPress();
            }}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: 14,
              paddingVertical: 14,
              paddingHorizontal: 8,
              borderRadius: 14,
              backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
            })}
          >
            {a.icon}
            <AppText tone={a.destructive ? 'danger' : 'primary'}>{a.label}</AppText>
          </Pressable>
        ))}
      </View>
    </BottomSheet>
  );
}
