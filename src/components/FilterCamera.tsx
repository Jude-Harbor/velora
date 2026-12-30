import React, { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { View } from 'react-native';
import { requestCameraPermissionsAsync } from 'expo-image-picker';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { cameraHtml } from '@/snap/cameraHtml';
import type { Filter } from '@/services/supabase/extras';

export interface CameraHandle {
  capture: () => void;
}
export interface FilterCameraProps {
  ref?: React.Ref<CameraHandle>;
  filter: Filter | null;
  onPhoto: (dataUrl: string) => void;
  onError: (message: string) => void;
}

const HTML = cameraHtml('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.5.0');

export function FilterCamera({ ref, filter, onPhoto, onError }: FilterCameraProps) {
  const web = useRef<WebView<object>>(null);
  const [allowed, setAllowed] = useState(false);
  const [ready, setReady] = useState(false);
  const send = useCallback((message: object) => web.current?.injectJavaScript(`window.velora && window.velora(${JSON.stringify(message)}); true;`), []);
  useImperativeHandle(ref, () => ({ capture: () => send({ capture: true }) }), [send]);

  useEffect(() => {
    requestCameraPermissionsAsync().then((p) => (p.granted ? setAllowed(true) : onError('Allow camera access to use filters.')));
  }, [onError]);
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
        const m = JSON.parse(e.nativeEvent.data);
        if (m.ready) setReady(true);
        if (m.photo) onPhoto(m.photo);
        if (m.error) onError(m.error);
      }}
      style={{ flex: 1, backgroundColor: '#000' }}
    />
  );
}
