import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { cameraHtml } from '@/snap/cameraHtml';
import type { FilterCameraProps } from './FilterCamera';

export type { CameraEvent, CameraHandle, FilterCameraProps } from './FilterCamera';

export function FilterCamera({ ref, filter, onEvent }: FilterCameraProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const send = useCallback((message: object) => frame.current?.contentWindow?.postMessage(message, '*'), []);
  useImperativeHandle(ref, () => ({ capture: () => send({ capture: true }), flip: () => send({ flip: true }) }), [send]);

  useEffect(() => {
    const listen = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return;
      if (e.data?.ready) setReady(true);
      onEvent(e.data ?? {});
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [onEvent]);
  useEffect(() => {
    if (ready) send({ filter });
  }, [ready, filter, send]);

  return <iframe ref={frame} title="Filter camera" allow="camera" srcDoc={cameraHtml(`${window.location.origin}/mediapipe`)} style={{ flex: 1, width: '100%', height: '100%', border: 0 }} />;
}
