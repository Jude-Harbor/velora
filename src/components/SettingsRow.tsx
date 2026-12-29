import React from 'react';
import { Pressable, Switch, View } from 'react-native';
import { Check, ChevronRight } from 'lucide-react-native';
import { useGlass } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

interface RowProps {
  title: string;
  subtitle?: string;
  value?: string;
  icon?: React.ReactNode;
  iconColor?: string;
  onPress?: () => void;
  /** Renders a switch instead of a chevron. */
  toggle?: { value: boolean; onChange: (v: boolean) => void };
  selected?: boolean;
  destructive?: boolean;
  last?: boolean;
  right?: React.ReactNode;
}

export function SettingsRow({ title, subtitle, value, icon, iconColor, onPress, toggle, selected, destructive, last, right }: RowProps) {
  const { colors } = useTheme();
  const interactive = !!onPress || !!toggle;
  return (
    <Pressable
      accessibilityRole={toggle ? 'switch' : onPress ? 'button' : undefined}
      accessibilityState={toggle ? { checked: toggle.value } : selected !== undefined ? { selected } : undefined}
      accessibilityLabel={`${title}${value ? `, ${value}` : ''}`}
      disabled={!interactive}
      onPress={toggle ? () => toggle.onChange(!toggle.value) : onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 16,
        backgroundColor: pressed ? colors.surface : 'transparent',
      })}
    >
      {icon ? (
        <View style={{ width: 28, alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </View>
      ) : null}
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 10,
          paddingVertical: 13,
          paddingRight: 16,
          borderBottomWidth: last ? 0 : 1,
          borderBottomColor: colors.separator,
        }}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="body" tone={destructive ? 'danger' : 'primary'}>
            {title}
          </AppText>
          {subtitle ? (
            <AppText variant="caption" tone="secondary">
              {subtitle}
            </AppText>
          ) : null}
        </View>
        {value ? (
          <AppText variant="callout" tone="secondary">
            {value}
          </AppText>
        ) : null}
        {right}
        {toggle ? (
          <Switch
            value={toggle.value}
            onValueChange={toggle.onChange}
            trackColor={{ false: colors.surfaceAlt, true: colors.primary }}
            thumbColor="#FFFFFF"
            // react-native-web only: its default "on" knob is teal.
            {...({ activeThumbColor: '#FFFFFF' } as object)}
            accessibilityLabel={title}
          />
        ) : selected !== undefined ? (
          selected ? <Check size={20} color={colors.primary} /> : null
        ) : onPress && !destructive ? (
          <ChevronRight size={18} color={colors.textTertiary} />
        ) : null}
      </View>
    </Pressable>
  );
}

export function SettingsSection({ title, children, footer }: { title?: string; children: React.ReactNode; footer?: string }) {
  const glass = useGlass();
  return (
    <View style={{ marginTop: 26 }}>
      {title ? (
        <AppText variant="callout" tone="secondary" weight="600" style={{ marginLeft: 32, marginBottom: 2 }}>
          {title}
        </AppText>
      ) : null}
      {/* Inset grouped card. */}
      <View style={[glass, { marginHorizontal: 16, marginTop: 6, borderRadius: 22, overflow: 'hidden' }]}>{children}</View>
      {footer ? (
        <AppText variant="caption" tone="tertiary" style={{ marginHorizontal: 32, marginTop: 8 }}>
          {footer}
        </AppText>
      ) : null}
    </View>
  );
}
