import React, { useEffect } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { AppText } from '@/components/AppText';
import { VeloraLogo } from '@/components/VeloraLogo';
import { services } from '@/services';
import { useTheme } from '@/theme/ThemeProvider';
import { nativeOnly } from '@/utils/motion';

function LoadingDot({ delay }: { delay: number }) {
  const { colors } = useTheme();
  const v = useSharedValue(0.25);
  useEffect(() => {
    v.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 450 }), withTiming(0.25, { duration: 450 })), -1));
  }, [delay, v]);
  const s = useAnimatedStyle(() => ({ opacity: v.value }));
  return <Animated.View style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary }, s]} />;
}

export default function Splash() {
  const router = useRouter();
  const { colors } = useTheme();

  useEffect(() => {
    let active = true;
    const minDelay = new Promise((r) => setTimeout(r, 1700));
    Promise.all([services.auth.hasSession(), minDelay]).then(([signedIn]) => {
      if (active) router.replace(signedIn ? '/(tabs)/chats' : '/welcome');
    });
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View entering={nativeOnly(FadeIn.duration(600))} style={{ alignItems: 'center', gap: 18 }}>
        <VeloraLogo size={96} />
        <AppText variant="display" style={{ letterSpacing: 6, fontSize: 30 }}>
          VELORA
        </AppText>
      </Animated.View>
      <View accessibilityLabel="Loading" style={{ position: 'absolute', bottom: 96, flexDirection: 'row', gap: 8 }}>
        <LoadingDot delay={0} />
        <LoadingDot delay={150} />
        <LoadingDot delay={300} />
      </View>
    </View>
  );
}
