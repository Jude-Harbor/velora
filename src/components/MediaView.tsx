import React, { useEffect } from 'react';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView as ExpoVideoView } from 'expo-video';
import { RTCView } from 'react-native-webrtc';

export interface StreamViewProps {
  stream?: MediaStream;
  muted?: boolean;
  mirror?: boolean;
}
export interface VideoViewProps {
  uri: string;
  paused?: boolean;
  onDuration?: (ms: number) => void;
  onEnded?: () => void;
}

/** Live camera from a call. Call audio plays by itself on phones. */
export function StreamView({ stream, mirror }: StreamViewProps) {
  if (!stream) return null;
  const native = stream as unknown as { toURL(): string };
  return <RTCView streamURL={native.toURL()} objectFit="cover" mirror={mirror} zOrder={mirror ? 1 : 0} style={{ flex: 1 }} />;
}

export function VideoView({ uri, paused, onDuration, onEnded }: VideoViewProps) {
  const player = useVideoPlayer(uri, (p) => p.play());
  useEventListener(player, 'sourceLoad', ({ duration }) => {
    if (duration > 0) onDuration?.(duration * 1000);
  });
  useEventListener(player, 'playToEnd', () => onEnded?.());
  useEffect(() => {
    if (paused) player.pause();
    else player.play();
  }, [paused, player]);
  return <ExpoVideoView player={player} nativeControls={false} contentFit="contain" style={{ flex: 1 }} />;
}
