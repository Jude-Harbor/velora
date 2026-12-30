import { useEffect } from 'react';
import { Platform, Vibration } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { useCall } from '@/hooks/useCall';

/** Short two-tone ring. Browsers only allow sound after the page has been clicked at least once. */
function ring() {
  try {
    const audio = new AudioContext();
    [660, 880].forEach((frequency, i) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = frequency;
      gain.gain.value = 0.08;
      osc.connect(gain).connect(audio.destination);
      osc.start(audio.currentTime + i * 0.35);
      osc.stop(audio.currentTime + i * 0.35 + 0.3);
    });
    setTimeout(() => audio.close(), 900);
  } catch {
    /* no sound is fine */
  }
}

/** Opens the call screen, from wherever you are, when someone calls. */
export function IncomingCallWatcher() {
  const call = useCall();
  const router = useRouter();
  const path = usePathname();
  const incoming = call.phase === 'incoming';

  useEffect(() => {
    if (incoming && call.conversationId && !path.startsWith('/call/')) {
      router.push({ pathname: '/call/[id]', params: { id: call.conversationId, mode: 'incoming', video: call.video ? '1' : '0' } });
    }
  }, [incoming, call.conversationId, call.video, path, router]);

  useEffect(() => {
    if (!incoming) return;
    if (Platform.OS !== 'web') {
      Vibration.vibrate([0, 700, 900], true);
      return () => Vibration.cancel();
    }
    ring();
    const t = setInterval(ring, 2000);
    return () => clearInterval(t);
  }, [incoming]);

  return null;
}
