import React from 'react';
import { TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { AppText } from './AppText';

interface Props extends TextInputProps {
  label: string;
  error?: string | null;
  helper?: string;
  helperTone?: 'secondary' | 'danger' | 'success';
  prefix?: string;
  right?: React.ReactNode;
}

export function TextField({ label, error, helper, helperTone = 'secondary', prefix, right, style, ...rest }: Props) {
  const { colors } = useTheme();
  const message = error ?? helper;
  const color = error ? colors.danger : helperTone === 'success' ? colors.success : helperTone === 'danger' ? colors.danger : colors.textSecondary;
  return (
    <View style={{ gap: 6 }}>
      <AppText variant="caption" tone="secondary" weight="600" style={{ marginLeft: 4 }}>
        {label}
      </AppText>
      <View
        style={{
          minHeight: 52,
          borderRadius: 16,
          backgroundColor: colors.surface,
          borderWidth: 1.5,
          borderColor: error ? colors.danger : colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          paddingHorizontal: 16,
          gap: 4,
        }}
      >
        {prefix ? <AppText tone="tertiary">{prefix}</AppText> : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor={colors.textTertiary}
          {...rest}
          style={[{ flex: 1, color: colors.text, fontSize: 16, paddingVertical: 12 }, style]}
        />
        {right}
      </View>
      {message ? (
        <AppText variant="caption" style={{ color, marginLeft: 4 }}>
          {message}
        </AppText>
      ) : null}
    </View>
  );
}
