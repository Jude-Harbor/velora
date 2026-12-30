import React from 'react';
import { Clapperboard } from 'lucide-react-native';
import { AppHeader } from '@/components/AppHeader';
import { EmptyState } from '@/components/EmptyState';
import { Screen } from '@/components/Screen';
import { useTheme } from '@/theme/ThemeProvider';

export default function ReelsScreen() {
  const { colors } = useTheme();
  return (
    <Screen>
      <AppHeader title="Reels" />
      <EmptyState icon={<Clapperboard size={34} color={colors.primary} />} title="Reels are coming" message="Short videos will arrive in a future update." />
    </Screen>
  );
}
