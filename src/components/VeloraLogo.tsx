import React from 'react';
import Svg, { Path, Rect } from 'react-native-svg';
import { brand } from '@/theme/tokens';

/** VELORA mark: a rounded tile holding a "V" whose right stroke ends in a chat tail. */
export function VeloraLogo({ size = 88 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 96 96" accessibilityLabel="VELORA logo">
      <Rect width="96" height="96" rx="28" fill={brand.periwinkle} />
      <Path d="M27 30 L48 66 L69 30" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M62 70 C70 70 74 66 74 60" stroke={brand.mint} strokeWidth="6" strokeLinecap="round" fill="none" />
    </Svg>
  );
}
