import React, { useEffect } from 'react';
import { useEventListener } from 'expo';
import { useVideoPlayer, VideoView as ExpoVideoView } from 'expo-video';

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

// Calls are web-only so far (see MediaView.web.tsx).
export function StreamView(_: StreamViewProps) {
  return null;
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
