import React from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAmbient } from '@/theme/glass';
import { useTheme } from '@/theme/ThemeProvider';

interface Props {
  children: React.ReactNode;
  /** Which safe-area edges to pad. Tab screens leave the bottom to the navigation bar. */
  edges?: ('top' | 'bottom')[];
  style?: StyleProp<ViewStyle>;
  surface?: boolean;
}

export function Screen({ children, edges = ['top', 'bottom'], style, surface }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const ambient = useAmbient();
  return (
    <View
      style={[
        {
          flex: 1,
          backgroundColor: surface ? colors.surface : colors.background,
          paddingTop: edges.includes('top') ? insets.top : 0,
          paddingBottom: edges.includes('bottom') ? insets.bottom : 0,
        },
        ambient,
        style,
      ]}
    >
      {children}
    </View>
  );
}
