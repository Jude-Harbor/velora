import React, { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';
import { Monitor, Smartphone } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { Screen } from '@/components/Screen';
import { SettingsRow, SettingsSection } from '@/components/SettingsRow';
import { SkeletonBlock } from '@/components/LoadingSkeleton';
import { services } from '@/services';
import { useTheme } from '@/theme/ThemeProvider';
import type { LinkedDevice } from '@/types';
import { formatConversationTime } from '@/utils/time';

export default function Devices() {
  const { colors } = useTheme();
  const [devices, setDevices] = useState<LinkedDevice[] | null>(null);
  useEffect(() => {
    services.auth.getLinkedDevices().then(setDevices);
  }, []);
  return (
    <Screen>
      <AppHeader title="Linked devices" back />
      <ScrollView contentContainerStyle={{ paddingBottom: 32 }}>
        {!devices ? (
          <SkeletonBlock width="90%" height={120} radius={20} style={{ margin: 16 }} />
        ) : (
          <SettingsSection footer="Only this device is shown. Managing other sessions isn’t available yet.">
            {devices.map((d, i) => (
              <SettingsRow
                key={d.id}
                icon={d.current ? <Smartphone size={18} color={colors.primary} /> : <Monitor size={18} color={colors.primary} />}
                title={d.name}
                subtitle={d.current ? 'Active now' : `Last active ${formatConversationTime(d.lastActive)}`}
                last={i === devices.length - 1}
              />
            ))}
          </SettingsSection>
        )}
      </ScrollView>
    </Screen>
  );
}
