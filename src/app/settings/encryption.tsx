import React from 'react';
import { ScrollView, View } from 'react-native';
import { ShieldAlert } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { AppText } from '@/components/AppText';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/ThemeProvider';

function Block({ title, children }: { title: string; children: string }) {
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="headline">{title}</AppText>
      <AppText tone="secondary">{children}</AppText>
    </View>
  );
}

export default function Encryption() {
  const { colors } = useTheme();
  return (
    <Screen>
      <AppHeader title="Security information" back />
      <ScrollView contentContainerStyle={{ padding: 24, gap: 24 }}>
        <View style={{ flexDirection: 'row', gap: 12, padding: 16, borderRadius: 18, backgroundColor: colors.dangerSoft }}>
          <ShieldAlert size={22} color={colors.danger} />
          <AppText variant="callout" style={{ flex: 1 }}>
            Messages are not end-to-end encrypted.
          </AppText>
        </View>
        <Block title="How your data is stored">
          Messages, photos, voice notes and statuses are stored on VELORA’s server. They are encrypted while travelling to it, and other users can’t read chats they aren’t part of.
        </Block>
        <Block title="Who else could read them">
          Whoever runs this VELORA server, and the hosting provider, can technically access stored content. Profile and group pictures can be opened by anyone who has their link.
        </Block>
        <Block title="Calls">
          Call audio and video go directly between the two devices, encrypted in transit. The other person’s device can learn your IP address.
        </Block>
        <Block title="Not available yet">
          End-to-end encryption of messages and files.
        </Block>
      </ScrollView>
    </Screen>
  );
}
