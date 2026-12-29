import React from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Lock, MessageCircle, Sparkles } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Screen } from '@/components/Screen';
import { VeloraLogo } from '@/components/VeloraLogo';
import { useTheme } from '@/theme/ThemeProvider';
import { nativeOnly } from '@/utils/motion';

function Point({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
      <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View style={{ flex: 1 }}>
        <AppText variant="headline">{title}</AppText>
        <AppText variant="callout" tone="secondary">
          {text}
        </AppText>
      </View>
    </View>
  );
}

export default function Welcome() {
  const router = useRouter();
  const { colors } = useTheme();
  return (
    <Screen>
      <View style={{ flex: 1, paddingHorizontal: 28, justifyContent: 'space-between', paddingVertical: 24 }}>
        <Animated.View entering={nativeOnly(FadeInDown.duration(500))} style={{ marginTop: 40, gap: 16 }}>
          <VeloraLogo size={72} />
          <AppText variant="display" style={{ fontSize: 38, lineHeight: 44 }}>
            Conversations,{'\n'}without compromise.
          </AppText>
          <AppText tone="secondary">A calm, private place to talk with the people who matter.</AppText>
        </Animated.View>

        <Animated.View entering={nativeOnly(FadeInDown.delay(150).duration(500))} style={{ gap: 22 }}>
          <Point icon={<MessageCircle size={22} color={colors.primary} />} title="Simple by design" text="Just your conversations, nothing in the way." />
          <Point icon={<Lock size={22} color={colors.primary} />} title="Privacy first" text="You choose who sees when you’re online." />
          <Point icon={<Sparkles size={22} color={colors.primary} />} title="Beautifully smooth" text="Fast, fluid and easy on the eyes." />
        </Animated.View>

        <Animated.View entering={nativeOnly(FadeInDown.delay(300).duration(500))} style={{ gap: 10 }}>
          <Button title="Get Started" onPress={() => router.push({ pathname: '/auth/email', params: { mode: 'signup' } })} />
          <Button title="Sign In" variant="ghost" onPress={() => router.push({ pathname: '/auth/email', params: { mode: 'signin' } })} />
          <AppText variant="caption" tone="tertiary" align="center">
            Messages are private from other users, but not end-to-end encrypted.
          </AppText>
        </Animated.View>
      </View>
    </Screen>
  );
}
