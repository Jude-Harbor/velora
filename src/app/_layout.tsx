import React, { useEffect } from 'react';
import { Stack, usePathname, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppText } from '@/components/AppText';
import { ActivityWatcher } from '@/components/ActivityWatcher';
import { IncomingCallWatcher } from '@/components/IncomingCallWatcher';
import { AppDataProvider } from '@/hooks/AppData';
import { useSeasonalIcon } from '@/hooks/useSeasonalIcon';
import { supabaseConfigured } from '@/lib/supabase';
import { services } from '@/services';
import { ThemeProvider, useTheme } from '@/theme/ThemeProvider';

function ThemedStack() {
  const { colors } = useTheme();
  useAuthGuard();
  return (
    <>
      <StatusBar style={colors.isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'slide_from_right',
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" options={{ animation: 'fade' }} />
        <Stack.Screen name="welcome" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="call/[id]" options={{ presentation: 'fullScreenModal', animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="status/viewer" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="new-chat" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="new-group" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="status/create" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
      </Stack>
    </>
  );
}

/** On the web any address can be opened directly, so signed-out visitors are sent to the start. */
function useAuthGuard() {
  const path = usePathname();
  const router = useRouter();
  useEffect(() => {
    if (path === '/' || path === '/welcome' || path.startsWith('/auth/')) return;
    services.auth.hasSession().then((ok) => {
      if (!ok) router.replace('/welcome');
    });
  }, [path, router]);
}

function NotConfigured() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background }}>
      <AppText>VELORA isn’t connected to its server yet. See the README for setup.</AppText>
    </View>
  );
}

export default function RootLayout() {
  useSeasonalIcon();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          {supabaseConfigured ? (
            <AppDataProvider>
              <ThemedStack />
              <IncomingCallWatcher />
      <ActivityWatcher />
            </AppDataProvider>
          ) : (
            <NotConfigured />
          )}
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
