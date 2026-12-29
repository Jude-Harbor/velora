import { Platform, ViewStyle } from 'react-native';
import { useTheme } from './ThemeProvider';

/**
 * Frosted "glass" surface: translucent fill, bright hairline edge and (on web) a real backdrop blur.
 * Native gets a more opaque fill because it has no blur here.
 */
export function useGlass(level: 'bar' | 'panel' | 'control' = 'control'): ViewStyle {
  const { colors } = useTheme();
  const web = Platform.OS === 'web';
  const alpha = web ? { bar: 0.6, panel: 0.72, control: 0.5 }[level] : 0.96;
  return {
    backgroundColor: colors.isDark ? `rgba(46,46,52,${alpha})` : `rgba(255,255,255,${alpha})`,
    borderWidth: 1,
    borderColor: colors.isDark ? 'rgba(255,255,255,0.11)' : 'rgba(17,25,35,0.08)',
    ...(web
      ? ({
          backdropFilter: 'blur(28px) saturate(180%)',
          boxShadow: colors.isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.08), 0 8px 28px rgba(0,0,0,0.28)'
            : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 28px rgba(17,25,35,0.10)',
        } as object)
      : null),
  };
}

/** Soft colour glows behind each screen, so the glass has something to refract (web only). */
export function useAmbient(): ViewStyle {
  const { colors } = useTheme();
  if (Platform.OS !== 'web') return {};
  const a = colors.isDark ? 0.16 : 0.14;
  return {
    backgroundImage: `radial-gradient(90% 55% at 0% 0%, rgba(138,155,255,${a}), transparent 70%), radial-gradient(80% 50% at 100% 100%, rgba(186,120,235,${a * 0.8}), transparent 70%), radial-gradient(60% 40% at 100% 20%, rgba(80,200,210,${a * 0.5}), transparent 70%)`,
  } as ViewStyle;
}
