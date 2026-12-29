import React from 'react';
import { Pressable, View } from 'react-native';
import { AppText } from './AppText';

export interface CallControl {
  key: string;
  label: string;
  icon: React.ReactNode;
  onPress: () => void;
  active?: boolean;
  tone?: 'default' | 'danger' | 'success';
}

export function CallControls({ controls }: { controls: CallControl[] }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 22 }}>
      {controls.map((c) => {
        const bg =
          c.tone === 'danger' ? '#E35D6A' : c.tone === 'success' ? '#35C99A' : c.active ? '#FFFFFF' : 'rgba(255,255,255,0.16)';
        return (
          <View key={c.key} style={{ alignItems: 'center', gap: 8, width: 72 }}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={c.label}
              accessibilityState={{ selected: !!c.active }}
              onPress={c.onPress}
              style={({ pressed }) => ({
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: bg,
                alignItems: 'center',
                justifyContent: 'center',
                opacity: pressed ? 0.8 : 1,
              })}
            >
              {c.icon}
            </Pressable>
            <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.85)' }} align="center">
              {c.label}
            </AppText>
          </View>
        );
      })}
    </View>
  );
}
