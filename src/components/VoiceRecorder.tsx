import React, { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { SharedValue, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Trash2 } from 'lucide-react-native';
import type { RecorderPhase } from '@/audio/useVoiceRecorder';
import { useTheme } from '@/theme/ThemeProvider';
import { formatDuration } from '@/utils/time';
import { AppText } from './AppText';
import { LiveWaveform } from './Waveform';

interface Props {
  phase: Exclude<RecorderPhase, 'idle'>;
  seconds: number;
  levels: number[];
  /** True once the finger has slid far enough left that releasing will cancel. */
  armed: boolean;
  /** 0..1 progress of the slide-left gesture; drives the hint's movement. */
  cancelProgress: SharedValue<number>;
  onCancel: () => void;
}

/**
 * The strip that replaces the text field while recording. Hold mode shows the slide-to-cancel hint;
 * locked and stopped modes show an explicit cancel button (send lives in the composer's action button).
 */
export function VoiceRecorder({ phase, seconds, levels, armed, cancelProgress, onCancel }: Props) {
  const { colors } = useTheme();
  const reduceMotion = useReducedMotion();
  const pulse = useSharedValue(1);
  const holding = phase === 'starting' || phase === 'recording';
  const hands = phase === 'locked' || phase === 'stopped';

  useEffect(() => {
    if (phase === 'recording' && !reduceMotion) pulse.value = withRepeat(withTiming(0.25, { duration: 700 }), -1, true);
    else pulse.value = 1;
  }, [phase, reduceMotion, pulse]);

  const dot = useAnimatedStyle(() => ({ opacity: pulse.value }));
  const hint = useAnimatedStyle(() => ({ opacity: 1 - cancelProgress.value * 0.8, transform: [{ translateX: -cancelProgress.value * 28 }] }));

  return (
    <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, height: 34 }}>
      {hands ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Discard recording"
          onPress={onCancel}
          style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.dangerSoft }}
        >
          <Trash2 size={17} color={colors.danger} />
        </Pressable>
      ) : null}
      <View
        accessibilityLiveRegion="polite"
        accessibilityLabel={phase === 'stopped' ? `Recording stopped, ${seconds} seconds` : `Recording, ${seconds} seconds`}
        style={{ flex: 1, height: 32, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 10 }}
      >
        <Animated.View style={[{ width: 10, height: 10, borderRadius: 5, backgroundColor: phase === 'stopped' ? colors.textTertiary : colors.danger }, dot]} />
        <AppText weight="600" style={{ fontVariant: ['tabular-nums'], minWidth: 36 }}>
          {formatDuration(seconds)}
        </AppText>
        <LiveWaveform levels={levels} color={phase === 'stopped' ? colors.textTertiary : colors.primary} />
        {holding ? (
          <Animated.View style={hint}>
            <AppText variant="caption" tone={armed ? 'danger' : 'secondary'} weight={armed ? '600' : '400'}>
              {armed ? 'Release to cancel' : '‹ Slide to cancel'}
            </AppText>
          </Animated.View>
        ) : phase === 'stopped' ? (
          <AppText variant="caption" tone="secondary">
            Stopped
          </AppText>
        ) : null}
      </View>
    </View>
  );
}
