import React, { useEffect, useRef } from 'react';
import type { StreamViewProps, VideoViewProps } from './MediaView';

export type { StreamViewProps, VideoViewProps };

const fill = { width: '100%', height: '100%', display: 'block' } as const;

/** Live camera or microphone from a call. */
export function StreamView({ stream, muted, mirror }: StreamViewProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !stream) return;
    el.srcObject = stream;
    el.play().catch(() => {});
  }, [stream]);
  return <video ref={ref} muted={muted} autoPlay playsInline style={{ ...fill, objectFit: 'cover', transform: mirror ? 'scaleX(-1)' : undefined }} />;
}

export function VideoView({ uri, paused, onDuration, onEnded }: VideoViewProps) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (paused) el.pause();
    // Browsers may refuse to autoplay with sound; fall back to muted.
    else
      el.play().catch(() => {
        el.muted = true;
        el.play().catch(() => {});
      });
  }, [paused, uri]);
  return (
    <video
      ref={ref}
      src={uri}
      playsInline
      onLoadedMetadata={(e) => {
        const seconds = e.currentTarget.duration;
        if (seconds && Number.isFinite(seconds)) onDuration?.(seconds * 1000);
      }}
      onEnded={onEnded}
      style={{ ...fill, objectFit: 'contain' }}
    />
  );
}
