import React from 'react';
import { Pressable, View } from 'react-native';
import { Pause, Play } from 'lucide-react-native';
import { useVoiceMessage } from '@/audio/VoicePlayer';
import { useTheme } from '@/theme/ThemeProvider';
import type { Message } from '@/types';
import { formatDuration } from '@/utils/time';
import { AppText } from './AppText';
import { Waveform } from './Waveform';

interface Props {
  message: Message;
  mine: boolean;
  /** Text/icon colour on the bubble. */
  fg: string;
  /** Soft fill used behind the play button and for un-played bars. */
  track: string;
}

/** Playable voice message: play/pause, progress, duration, 1x/1.5x/2x speed, unplayed indicator. */
export function VoiceMessage({ message, mine, fg, track }: Props) {
  const { colors } = useTheme();
  const { state, toggle, cycleRate } = useVoiceMessage(message);
  const total = state.active && state.duration > 0 ? state.duration : message.durationSec ?? 0;
  const progress = total > 0 ? Math.min(1, state.position / total) : 0;
  const unplayed = !mine && !message.played;
  const barColor = unplayed ? colors.primary : fg;
  const shown = state.active && (state.playing || state.position > 0) ? state.position : total;
  const label = `${state.playing ? 'Pause' : 'Play'} voice message, ${formatDuration(total)}${unplayed ? ', not yet played' : ''}`;

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, width: 232 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={toggle}
        hitSlop={6}
        style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: unplayed ? colors.primarySoft : track, alignItems: 'center', justifyContent: 'center' }}
      >
        {state.playing ? <Pause size={17} color={barColor} fill={barColor} /> : <Play size={17} color={barColor} fill={barColor} style={{ marginLeft: 2 }} />}
      </Pressable>
      <View style={{ flex: 1, gap: 4 }}>
        <Waveform bars={message.waveform} progress={progress} color={barColor} dimColor={mine ? 'rgba(255,255,255,0.4)' : colors.textTertiary} height={24} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {unplayed ? <View accessibilityLabel="Unplayed" style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: colors.primary }} /> : null}
          <AppText variant="micro" style={{ color: state.error ? colors.danger : fg, fontVariant: ['tabular-nums'] }}>
            {state.error ? 'Couldn’t play' : formatDuration(shown)}
          </AppText>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Playback speed ${state.rate} times. Tap to change.`}
            onPress={cycleRate}
            hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
            style={{ paddingHorizontal: 7, paddingVertical: 1, borderRadius: 9, backgroundColor: mine ? 'rgba(255,255,255,0.22)' : colors.primarySoft }}
          >
            <AppText variant="micro" style={{ color: fg, fontVariant: ['tabular-nums'] }}>
              {state.rate}x
            </AppText>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
