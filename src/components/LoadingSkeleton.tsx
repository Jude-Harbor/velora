import React, { useEffect } from 'react';
import { View, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';

export function SkeletonBlock({ width, height, radius = 8, style }: { width: number | `${number}%`; height: number; radius?: number; style?: ViewStyle }) {
  const { colors } = useTheme();
  const o = useSharedValue(0.5);
  useEffect(() => {
    o.value = withRepeat(withTiming(1, { duration: 800 }), -1, true);
  }, [o]);
  const a = useAnimatedStyle(() => ({ opacity: o.value }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: colors.surfaceAlt }, style, a]} />;
}

/** Placeholder rows shaped like ConversationTile. */
export function LoadingSkeleton({ rows = 7 }: { rows?: number }) {
  return (
    <View accessibilityLabel="Loading" style={{ paddingTop: 8 }}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10, gap: 14 }}>
          <SkeletonBlock width={52} height={52} radius={26} />
          <View style={{ flex: 1, gap: 8 }}>
            <SkeletonBlock width={`${45 + ((i * 13) % 30)}%`} height={14} />
            <SkeletonBlock width={`${60 + ((i * 7) % 30)}%`} height={12} />
          </View>
        </View>
      ))}
    </View>
  );
}
