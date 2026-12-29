import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';

function Dot({ delay, color }: { delay: number; color: string }) {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 320 }), withTiming(0, { duration: 320 })), -1));
  }, [delay, v]);
  const s = useAnimatedStyle(() => ({ opacity: 0.35 + v.value * 0.65, transform: [{ translateY: -v.value * 3 }] }));
  return <Animated.View style={[{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }, s]} />;
}

export function TypingIndicator({ bubble = true }: { bubble?: boolean }) {
  const { colors } = useTheme();
  const dots = (
    <View accessibilityLabel="Typing" style={{ flexDirection: 'row', gap: 5, alignItems: 'center', height: 14 }}>
      <Dot delay={0} color={colors.textTertiary} />
      <Dot delay={140} color={colors.textTertiary} />
      <Dot delay={280} color={colors.textTertiary} />
    </View>
  );
  if (!bubble) return dots;
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        backgroundColor: colors.bubbleIn,
        borderRadius: 20,
        borderBottomLeftRadius: 6,
        paddingHorizontal: 14,
        paddingVertical: 12,
        marginLeft: 12,
        marginVertical: 4,
        borderWidth: colors.isDark ? 0 : 1,
        borderColor: colors.border,
      }}
    >
      {dots}
    </View>
  );
}
