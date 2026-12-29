import React, { useState } from 'react';
import { View } from 'react-native';

const FALLBACK = [0.3, 0.5, 0.4, 0.7, 0.5, 0.9, 0.6, 0.4, 0.8, 0.5, 0.3, 0.6, 0.45, 0.8, 0.4, 0.55, 0.7, 0.4, 0.5, 0.3, 0.6, 0.45, 0.75, 0.5];

interface BarsProps {
  bars: number[];
  height?: number;
  barWidth?: number;
  gap?: number;
  color: string;
}

/** Static waveform. Bars before `progress` (0..1) use `color`, the rest `dimColor`. */
export function Waveform({ bars, progress = 0, color, dimColor, height = 26, barWidth = 3, gap = 2 }: Omit<BarsProps, 'bars'> & { bars?: number[]; progress?: number; dimColor: string }) {
  const data = bars && bars.length > 0 ? bars : FALLBACK;
  const filled = Math.round(progress * data.length);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height, gap }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {data.map((v, i) => (
        <View key={i} style={{ width: barWidth, height: Math.max(3, v * height), borderRadius: barWidth, backgroundColor: i < filled ? color : dimColor }} />
      ))}
    </View>
  );
}

/** Live input level bars sized to the available width; the newest sample is on the right. */
export function LiveWaveform({ levels, color, height = 28, barWidth = 3, gap = 2 }: Omit<BarsProps, 'bars'> & { levels: number[] }) {
  const [width, setWidth] = useState(0);
  const count = Math.max(4, Math.floor((width + gap) / (barWidth + gap)));
  const slice = levels.slice(-count);
  const padded = [...Array(Math.max(0, count - slice.length)).fill(0.06), ...slice];
  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', height, gap, overflow: 'hidden' }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {width > 0
        ? padded.map((v, i) => (
            <View key={i} style={{ width: barWidth, height: Math.max(3, v * height), borderRadius: barWidth, backgroundColor: color, opacity: v <= 0.06 ? 0.35 : 1 }} />
          ))
        : null}
    </View>
  );
}
