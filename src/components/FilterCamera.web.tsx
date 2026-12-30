import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { cameraHtml } from '@/snap/cameraHtml';
import type { FilterCameraProps } from './FilterCamera';

export type { CameraHandle, FilterCameraProps } from './FilterCamera';

export function FilterCamera({ ref, filter, onPhoto, onError }: FilterCameraProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const send = useCallback((message: object) => frame.current?.contentWindow?.postMessage(message, '*'), []);
  useImperativeHandle(ref, () => ({ capture: () => send({ capture: true }) }), [send]);

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.ready) setReady(true);
      if (e.data?.photo) onPhoto(e.data.photo);
      if (e.data?.error) onError(e.data.error);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [onPhoto, onError]);
  useEffect(() => {
    if (ready) send({ filter });
  }, [ready, filter, send]);

  return <iframe ref={frame} title="Filter camera" allow="camera" srcDoc={cameraHtml(`${window.location.origin}/mediapipe`)} style={{ flex: 1, width: '100%', height: '100%', border: 0 }} />;
}
