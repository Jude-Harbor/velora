import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react-native';
import { AppText } from '@/components/AppText';
import { Avatar } from '@/components/Avatar';
import { CallControl, CallControls } from '@/components/CallControls';
import { StreamView } from '@/components/MediaView';
import { Screen } from '@/components/Screen';
import { conversationTitle, otherUser, useAppData, useConversation } from '@/hooks/AppData';
import { useCall } from '@/hooks/useCall';
import { services } from '@/services';
import { darkPalette } from '@/theme/tokens';
import { formatDuration } from '@/utils/time';

export default function CallScreen() {
  const { id, mode = 'outgoing', video = '0' } = useLocalSearchParams<{ id: string; mode?: string; video?: string }>();
  const router = useRouter();
  const { users, me } = useAppData();
  const conversation = useConversation(id);
  const other = conversation ? otherUser(conversation, users, me?.id) : undefined;
  const name = conversation ? conversationTitle(conversation, users, me?.id) : 'Call';
  const call = useCall();
  const started = useRef(false);
  const [now, setNow] = useState(() => Date.now());

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/(tabs)/chats');
  }, [router]);

  // Place the call once the conversation is known.
  useEffect(() => {
    if (mode !== 'outgoing' || started.current || !id || !other?.id) return;
    started.current = true;
    services.calls.dismiss();
    services.calls.start(id, other.id, video === '1');
  }, [mode, id, other?.id, video]);

  useEffect(() => {
    if (call.phase !== 'ended') return;
    const t = setTimeout(leave, 1800);
    return () => clearTimeout(t);
  }, [call.phase, leave]);

  // Leaving the screen ends the call. (A reload on this address has nothing to resume.)
  useEffect(
    () => () => {
      services.calls.hangup();
      services.calls.dismiss();
    },
    [],
  );

  useEffect(() => {
    if (call.phase !== 'active') return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [call.phase]);

  const status = {
    idle: mode === 'outgoing' ? 'Starting…' : 'Call ended',
    calling: 'Calling…',
    incoming: call.video ? 'Incoming video call' : 'Incoming voice call',
    connecting: 'Connecting…',
    active: formatDuration(Math.max(0, Math.floor((now - (call.startedAt ?? now)) / 1000))),
    ended: call.message ?? 'Call ended',
  }[call.phase];

  const dark = { size: 28, color: darkPalette.background } as const;
  const white = { size: 28, color: '#FFFFFF' } as const;
  const end: CallControl = {
    key: 'end',
    label: call.phase === 'incoming' ? 'Decline' : 'End',
    tone: 'danger',
    icon: <PhoneOff {...white} />,
    onPress: () => {
      services.calls.hangup();
      leave();
    },
  };
  const controls: CallControl[] =
    call.phase === 'incoming'
      ? [end, { key: 'accept', label: 'Accept', tone: 'success', icon: call.video ? <Video {...white} /> : <Phone {...white} />, onPress: () => services.calls.accept() }]
      : [
          { key: 'mute', label: call.muted ? 'Unmute' : 'Mute', active: call.muted, icon: call.muted ? <MicOff {...dark} /> : <Mic {...white} />, onPress: () => services.calls.toggleMute() },
          ...(call.video
            ? [{ key: 'cam', label: call.cameraOff ? 'Camera on' : 'Camera off', active: call.cameraOff, icon: call.cameraOff ? <VideoOff {...dark} /> : <Video {...white} />, onPress: () => services.calls.toggleCamera() }]
            : []),
          end,
        ];

  const showRemoteVideo = call.video && call.phase === 'active' && !!call.remote;

  return (
    <Screen style={{ backgroundColor: darkPalette.background }}>
      <StatusBar style="light" />
      {call.remote ? (
        // Also carries the sound on voice calls, so it stays mounted (just invisible).
        <View style={showRemoteVideo ? { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 } : { position: 'absolute', width: 1, height: 1, opacity: 0 }}>
          <StreamView stream={call.remote} />
        </View>
      ) : null}
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 48 }}>
        {call.video && call.local && !call.cameraOff ? (
          <View accessibilityLabel="Your camera" style={{ position: 'absolute', right: 16, top: 24, width: 110, height: 150, borderRadius: 18, overflow: 'hidden', backgroundColor: darkPalette.surfaceAlt, zIndex: 1 }}>
            <StreamView stream={call.local} muted mirror />
          </View>
        ) : null}

        <View style={{ flex: 1, alignItems: 'center', justifyContent: showRemoteVideo ? 'flex-end' : 'center', gap: 20, paddingBottom: 20 }}>
          {showRemoteVideo ? null : <Avatar name={name} uri={other?.avatarUri} color={other?.avatarColor} size={148} />}
          <View style={{ alignItems: 'center', gap: 6, paddingHorizontal: 32 }}>
            <AppText variant="title" style={{ color: '#FFFFFF' }}>
              {name}
            </AppText>
            <AppText variant="headline" align="center" style={{ color: call.phase === 'active' ? '#35C99A' : 'rgba(255,255,255,0.75)', fontVariant: ['tabular-nums'] }}>
              {status}
            </AppText>
          </View>
        </View>

        <View style={{ paddingBottom: 40 }}>{call.phase === 'ended' ? null : <CallControls controls={controls} />}</View>
      </View>
    </Screen>
  );
}
