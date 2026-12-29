import { Platform } from 'react-native';

export const brand = {
  midnight: '#111923',
  periwinkle: '#6B8DFF',
  cloud: '#F4F5F8',
  mint: '#35C99A',
  error: '#E35D6A',
} as const;

export interface Palette {
  isDark: boolean;
  background: string;
  surface: string;
  surfaceAlt: string;
  text: string;
  textSecondary: string;
  textTertiary: string;
  border: string;
  /** Hairline between list rows and sections. */
  separator: string;
  primary: string;
  onPrimary: string;
  primarySoft: string;
  success: string;
  danger: string;
  dangerSoft: string;
  bubbleOut: string;
  bubbleOutText: string;
  bubbleIn: string;
  bubbleInText: string;
  overlay: string;
  shadow: string;
}

export const lightPalette: Palette = {
  isDark: false,
  background: '#FFFFFF',
  surface: brand.cloud,
  surfaceAlt: '#ECEEF3',
  text: brand.midnight,
  textSecondary: '#5F6B7A',
  textTertiary: '#98A1AE',
  border: 'rgba(17,25,35,0.10)',
  separator: 'rgba(17,25,35,0.09)',
  primary: brand.periwinkle,
  onPrimary: '#FFFFFF',
  primarySoft: 'rgba(107,141,255,0.14)',
  success: brand.mint,
  danger: brand.error,
  dangerSoft: 'rgba(227,93,106,0.12)',
  bubbleOut: '#3E4C8A',
  bubbleOutText: '#FFFFFF',
  bubbleIn: '#EDEEF2',
  bubbleInText: brand.midnight,
  overlay: 'rgba(17,25,35,0.45)',
  shadow: '#111923',
};

/**
 * Charcoal / graphite dark theme. Neutral greys with a single soft periwinkle accent.
 * Contrast (WCAG): text on background ~16:1, secondary ~7:1, tertiary ~5.5:1 (4.5:1 on elevated), accent on background ~7:1,
 * onPrimary (charcoal) on accent ~7:1, white on bubbleOut ~6:1.
 */
export const darkPalette: Palette = {
  isDark: true,
  background: '#171717',
  surface: '#222222',
  surfaceAlt: '#2B2B2B',
  text: '#F5F5F7',
  textSecondary: '#A1A1AA',
  textTertiary: '#92929B',
  border: '#383838',
  separator: '#2C2C2C',
  primary: '#8A9BFF',
  onPrimary: '#171717',
  primarySoft: 'rgba(138,155,255,0.16)',
  success: brand.mint,
  danger: brand.error,
  dangerSoft: 'rgba(227,93,106,0.16)',
  bubbleOut: '#4F5B9E',
  bubbleOutText: '#FFFFFF',
  bubbleIn: '#2B2B2B',
  bubbleInText: '#F5F5F7',
  overlay: 'rgba(0,0,0,0.6)',
  shadow: '#000000',
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 } as const;

export const fontFamily = Platform.select({
  ios: 'System',
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI Variable Text", "Segoe UI", Roboto, sans-serif',
  default: 'sans-serif',
});

export const typography = {
  largeTitle: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  display: { fontSize: 34, lineHeight: 40, fontWeight: '700', letterSpacing: -0.5 },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '700', letterSpacing: -0.3 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600', letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  callout: { fontSize: 15, lineHeight: 20, fontWeight: '400' },
  bubble: { fontSize: 16, lineHeight: 21, fontWeight: '400' },
  caption: { fontSize: 13, lineHeight: 17, fontWeight: '400' },
  micro: { fontSize: 11, lineHeight: 14, fontWeight: '500' },
} as const;

export type TypographyVariant = keyof typeof typography;
