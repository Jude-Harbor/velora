import React from 'react';
import { Pressable, View } from 'react-native';
import { Check } from 'lucide-react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';

export interface Choice<T extends string> {
  value: T;
  label: string;
  description?: string;
}

interface Props<T extends string> {
  visible: boolean;
  title: string;
  options: Choice<T>[];
  value: T;
  onChange: (v: T) => void;
  onClose: () => void;
}

export function ChoiceSheet<T extends string>({ visible, title, options, value, onChange, onClose }: Props<T>) {
  const { colors } = useTheme();
  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <AppText variant="headline" style={{ paddingHorizontal: 4, marginBottom: 6 }}>
        {title}
      </AppText>
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="radio"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => {
            onChange(o.value);
            onClose();
          }}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 14, backgroundColor: pressed ? colors.surfaceAlt : 'transparent' })}
        >
          <View style={{ flex: 1 }}>
            <AppText>{o.label}</AppText>
            {o.description ? (
              <AppText variant="caption" tone="secondary">
                {o.description}
              </AppText>
            ) : null}
          </View>
          {o.value === value ? <Check size={20} color={colors.primary} /> : null}
        </Pressable>
      ))}
    </BottomSheet>
  );
}
