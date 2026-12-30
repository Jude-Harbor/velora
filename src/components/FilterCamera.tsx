import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import { requestCameraPermissionsAsync } from 'expo-image-picker';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { cameraHtml } from '@/snap/cameraHtml';
import type { Filter } from '@/services/supabase/extras';

export interface CameraHandle {
  capture: () => void;
  /** Switches between the front and back camera. */
  flip: () => void;
}

/** What the camera page reports. */
export interface CameraEvent {
  ready?: boolean;
  tracking?: boolean;
  face?: boolean;
  photo?: string;
  error?: string;
}
export interface FilterCameraProps {
  ref?: React.Ref<CameraHandle>;
  filter: Filter | null;
  onEvent: (event: CameraEvent) => void;
}

const HTML = cameraHtml('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0');

export function FilterCamera({ ref, filter, onEvent }: FilterCameraProps) {
  const web = useRef<WebView<object>>(null);
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const send = useCallback((message: object) => web.current?.injectJavaScript(`window.velora && window.velora(${JSON.stringify(message)}); true;`), []);
  useImperativeHandle(ref, () => ({ capture: () => send({ capture: true }), flip: () => send({ flip: true }) }), [send]);

  useEffect(() => {
    requestCameraPermissionsAsync().then((p) => (p.granted ? setAllowed(true) : onEvent({ error: 'Allow camera access to use filters.' })));
  }, [onEvent]);
  useEffect(() => {
    if (ready) send({ filter });
  }, [ready, filter, send]);

  if (!allowed) return <View style={{ flex: 1, backgroundColor: '#000' }} />;
  return (
    <WebView<object>
      ref={web}
      // A secure address is what lets the page open the camera.
      source={{ html: HTML, baseUrl: 'https://localhost' }}
      originWhitelist={['https://localhost*']}
      mediaPlaybackRequiresUserAction={false}
      allowsInlineMediaPlayback
      mediaCapturePermissionGrantType="grant"
      onMessage={(e: WebViewMessageEvent) => {
        const m = JSON.parse(e.nativeEvent.data) as CameraEvent;
        if (m.ready) setReady(true);
        onEvent(m);
      }}
      style={{ flex: 1, backgroundColor: '#000' }}
    />
  );
}
