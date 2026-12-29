import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { Mic, MicOff, Phone, PhoneOff, SwitchCamera, Video, VideoOff, Volume2 } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { CallControl, CallControls } from '@/components/CallControls';
import { Screen } from '@/components/Screen';
import { conversationTitle, otherUser, useAppData, useConversation } from '@/hooks/AppData';
import { services } from '@/services';
import { darkPalette } from '@/theme/tokens';
import { formatDuration } from '@/utils/time';

type Phase = 'incoming' | 'calling' | 'active';

function Pulse() {
  const v = useSharedValue(0);
  useEffect(() => {
    v.value = withRepeat(withTiming(1, { duration: 1800 }), -1);
  }, [v]);
  const a = useAnimatedStyle(() => ({ opacity: 0.35 * (1 - v.value), transform: [{ scale: 1 + v.value * 0.7 }] }));
  return <Animated.View style={[{ position: 'absolute', width: 168, height: 168, borderRadius: 84, backgroundColor: darkPalette.primary }, a]} />;
}

/** Call screen layout only: no media or signalling exists yet, so a call never connects. */
export default function CallScreen() {
  const { id, mode = 'outgoing', video = '0' } = useLocalSearchParams<{ id: string; mode?: string; video?: string }>();
  const router = useRouter();
  const { users, me } = useAppData();
  const conversation = useConversation(id);
  const other = conversation ? otherUser(conversation, users, me?.id) : undefined;
  const name = conversation ? conversationTitle(conversation, users, me?.id) : 'Unknown';

  const [isVideo, setIsVideo] = useState(video === '1');
  const [phase, setPhase] = useState<Phase>(mode === 'incoming' ? 'incoming' : 'calling');
  const [seconds, setSeconds] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(false);
  const [camOff, setCamOff] = useState(false);

  const end = () => {
    if (id) services.calls.end(id, mode === 'incoming' ? 'incoming' : 'outgoing');
    router.canGoBack() ? router.back() : router.replace('/(tabs)/chats');
  };

  useEffect(() => {
    if (phase !== 'active') return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const status =
    phase === 'incoming' ? (isVideo ? 'Incoming video call' : 'Incoming voice call') : phase === 'calling' ? 'Calls aren’t available yet' : formatDuration(seconds);

  const iconProps = { size: 28, color: darkPalette.background } as const;
  const white = { size: 28, color: '#FFFFFF' } as const;

  const activeControls: CallControl[] = [
    { key: 'mute', label: muted ? 'Unmute' : 'Mute', active: muted, icon: muted ? <MicOff {...iconProps} /> : <Mic {...white} />, onPress: () => setMuted((m) => !m) },
    isVideo
      ? { key: 'cam', label: camOff ? 'Camera on' : 'Camera off', active: camOff, icon: camOff ? <VideoOff {...iconProps} /> : <Video {...white} />, onPress: () => setCamOff((c) => !c) }
      : { key: 'video', label: 'Video', icon: <Video {...white} />, onPress: () => setIsVideo(true) },
    isVideo
      ? { key: 'flip', label: 'Flip', icon: <SwitchCamera {...white} />, onPress: () => {} }
      : { key: 'speaker', label: 'Speaker', active: speaker, icon: <Volume2 {...(speaker ? iconProps : white)} />, onPress: () => setSpeaker((s) => !s) },
    { key: 'end', label: 'End', tone: 'danger', icon: <PhoneOff {...white} />, onPress: end },
  ];
  // Flip has no effect without a camera; hide it rather than leave a dead button.
  const controls = activeControls.filter((c) => c.key !== 'flip');

  const incomingControls: CallControl[] = [
    { key: 'decline', label: 'Decline', tone: 'danger', icon: <PhoneOff {...white} />, onPress: end },
    { key: 'accept', label: 'Accept', tone: 'success', icon: isVideo ? <Video {...white} /> : <Phone {...white} />, onPress: () => setPhase('active') },
  ];

  const videoActive = isVideo && phase === 'active';

  return (
    <Screen style={{ backgroundColor: videoActive ? '#101010' : darkPalette.background }}>
      <StatusBar style="light" />
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 48 }}>
        <View style={{ backgroundColor: 'rgba(255,255,255,0.12)', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 12 }}>
          <AppText variant="micro" style={{ color: 'rgba(255,255,255,0.8)' }}>
            Not connected
          </AppText>
        </View>

        {videoActive && !camOff ? (
          <View accessibilityLabel="Your camera preview" style={{ position: 'absolute', right: 16, top: 24, width: 96, height: 136, borderRadius: 16, backgroundColor: darkPalette.surfaceAlt, borderWidth: 1, borderColor: darkPalette.border, alignItems: 'center', justifyContent: 'center' }}>
            <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.7)' }}>
              You
            </AppText>
          </View>
        ) : null}

        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 20 }}>
          <View style={{ alignItems: 'center', justifyContent: 'center', width: 200, height: 200 }}>
            {phase !== 'active' ? <Pulse /> : null}
            <Avatar name={name} uri={other?.avatarUri} color={other?.avatarColor} size={videoActive ? 132 : 148} />
          </View>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <AppText variant="title" style={{ color: '#FFFFFF' }}>
              {name}
            </AppText>
            <AppText variant="headline" style={{ color: phase === 'active' ? '#35C99A' : 'rgba(255,255,255,0.7)', fontVariant: ['tabular-nums'] }}>
              {status}
            </AppText>
            {phase === 'active' && muted ? (
              <AppText variant="caption" style={{ color: 'rgba(255,255,255,0.6)' }}>
                You’re muted
              </AppText>
            ) : null}
          </View>
        </View>

        <View style={{ paddingBottom: 40 }}>
          <CallControls controls={phase === 'incoming' ? incomingControls : controls} />
        </View>
      </View>
    </Screen>
  );
}
