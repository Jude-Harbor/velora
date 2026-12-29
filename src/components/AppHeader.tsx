import React from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

export interface HeaderAction {
  icon: React.ReactNode;
  label: string;
  onPress: () => void;
}

interface Props {
  title?: string;
  subtitle?: string;
  /** Large left-aligned title for top-level tabs. */
  large?: boolean;
  back?: boolean;
  onBack?: () => void;
  left?: React.ReactNode;
  center?: React.ReactNode;
  actions?: HeaderAction[];
  border?: boolean;
}

export function IconButton({ icon, label, onPress, tinted }: HeaderAction & { tinted?: boolean }) {
  const { colors } = useTheme();
  const glass = useGlass();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [
        glass,
        { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
        tinted && { backgroundColor: colors.primarySoft },
        pressed && { opacity: 0.6 },
      ]}
    >
      {icon}
    </Pressable>
  );
}

export function AppHeader({ title, subtitle, large, back, onBack, left, center, actions = [], border }: Props) {
  const { colors } = useTheme();
  const router = useRouter();
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/chats')));
  return (
    <View
      style={{
        minHeight: large ? 64 : 56,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 12,
        gap: 4,
        borderBottomWidth: border ? 1 : 0,
        borderBottomColor: colors.separator,
      }}
    >
      {back ? (
        <IconButton icon={<ChevronLeft size={26} color={colors.text} />} label="Back" onPress={goBack} />
      ) : null}
      {left}
      {center ? (
        <View style={{ flex: 1 }}>{center}</View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: back ? 4 : large ? 10 : 8 }}>
          {title ? (
            <AppText variant={large ? 'largeTitle' : 'headline'} numberOfLines={1}>
              {title}
            </AppText>
          ) : null}
          {subtitle ? (
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {subtitle}
            </AppText>
          ) : null}
        </View>
      )}
      {actions.map((a) => (
        <IconButton key={a.label} {...a} />
      ))}
    </View>
  );
}
