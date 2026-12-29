import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AppState, Linking, Platform } from 'react-native';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';

export type RecorderPhase = 'idle' | 'starting' | 'recording' | 'locked' | 'stopped';

export interface VoiceRecording {
  uri: string;
  durationSec: number;
  /** 0..1 bars sampled from the real microphone level. */
  waveform: number[];
}

export const MIN_RECORDING_MS = 800;
const WAVE_BARS = 32;
const LIVE_BARS = 48;

/** Maps a metering value in dBFS (about -160..0) to a 0.06..1 bar height. */
function levelFromDb(db: number | undefined): number {
  if (db == null || !Number.isFinite(db)) return 0.06;
  return Math.min(1, Math.max(0.06, (db + 50) / 50));
}

function downsample(levels: number[]): number[] {
  if (levels.length === 0) return Array.from({ length: WAVE_BARS }, () => 0.06);
  const out: number[] = [];
  for (let i = 0; i < WAVE_BARS; i++) {
    const a = Math.floor((i * levels.length) / WAVE_BARS);
    const b = Math.max(a + 1, Math.floor(((i + 1) * levels.length) / WAVE_BARS));
    let max = 0;
    for (let j = a; j < b && j < levels.length; j++) max = Math.max(max, levels[j]);
    out.push(max);
  }
  const peak = Math.max(...out, 0.2);
  return out.map((v) => Math.max(0.08, Math.min(1, v / peak)));
}

interface Options {
  /** Shown when a tap/short press did not produce a recording. */
  onHint?: (message: string) => void;
}

/**
 * Real microphone recording on top of expo-audio. Handles permission denial, a release that happens
 * before the recorder is ready, system interruptions (calls, backgrounding) and cleanup on unmount.
 */
export function useVoiceRecorder({ onHint }: Options = {}) {
  const [phase, setPhaseState] = useState<RecorderPhase>('idle');
  const phaseRef = useRef<RecorderPhase>('idle');
  const stoppingRef = useRef(false);
  const pendingRef = useRef<'cancel' | 'lock' | null>(null);
  const levelsRef = useRef<number[]>([]);
  const lastMsRef = useRef(0);
  const resultRef = useRef<VoiceRecording | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [levels, setLevels] = useState<number[]>([]);

  const setPhase = useCallback((p: RecorderPhase) => {
    phaseRef.current = p;
    setPhaseState(p);
  }, []);

  const buildResult = useCallback((uri: string | null, ms: number): VoiceRecording | null => {
    if (!uri || ms < MIN_RECORDING_MS) return null;
    return { uri, durationSec: Math.max(1, Math.round(ms / 1000)), waveform: downsample(levelsRef.current) };
  }, []);

  const recorderRef = useRef<ReturnType<typeof useAudioRecorder> | null>(null);

  const interrupt = useCallback(async () => {
    const ph = phaseRef.current;
    if (stoppingRef.current || (ph !== 'recording' && ph !== 'locked')) return;
    stoppingRef.current = true;
    const rec = recorderRef.current;
    try {
      await rec?.stop();
    } catch {
      /* already stopped */
    }
    const ms = Math.max(lastMsRef.current, (rec?.currentTime ?? 0) * 1000);
    resultRef.current = buildResult(rec?.uri ?? null, ms);
    stoppingRef.current = false;
    setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    // Keep what was captured so the user can still send or discard it.
    setPhase(resultRef.current ? 'stopped' : 'idle');
    if (!resultRef.current) onHint?.('Recording was interrupted');
  }, [buildResult, onHint, setPhase]);

  const recorder = useAudioRecorder({ ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true }, (status) => {
    if ((status.isFinished || status.hasError) && !stoppingRef.current) interrupt();
  });
  useEffect(() => {
    recorderRef.current = recorder;
  });
  const rs = useAudioRecorderState(recorder, 80);

  // Sample the real input level while recording.
  useEffect(() => {
    if ((phase !== 'recording' && phase !== 'locked') || !rs.isRecording) return;
    lastMsRef.current = rs.durationMillis;
    const lv = levelFromDb(rs.metering);
    levelsRef.current.push(lv);
    setLevels((prev) => [...prev.slice(-(LIVE_BARS - 1)), lv]);
    const s = Math.floor(rs.durationMillis / 1000);
    setSeconds((prev) => (prev === s ? prev : s));
  }, [rs, phase]);

  // Backgrounding stops system audio capture on Android; keep what we have.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && interrupt());
    return () => sub.remove();
  }, [interrupt]);

  // Release the microphone when leaving the conversation.
  useEffect(
    () => () => {
      const ph = phaseRef.current;
      if (ph === 'recording' || ph === 'locked') {
        stoppingRef.current = true;
        recorderRef.current?.stop().catch(() => {});
      }
      setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    },
    [],
  );

  const reset = useCallback(() => {
    levelsRef.current = [];
    lastMsRef.current = 0;
    resultRef.current = null;
    pendingRef.current = null;
    setLevels([]);
    setSeconds(0);
    setPhase('idle');
  }, [setPhase]);

  const start = useCallback(async () => {
    if (phaseRef.current !== 'idle') return;
    reset();
    setPhase('starting');
    const pending = () => pendingRef.current as 'cancel' | 'lock' | null; // may change while awaiting
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        setPhase('idle');
        if (Platform.OS === 'web') {
          onHint?.('Allow microphone access in your browser to record');
          return;
        }
        Alert.alert(
          'Microphone access needed',
          perm.canAskAgain ? 'Allow microphone access to record voice messages.' : 'Microphone access is turned off. Enable it in system settings to record voice messages.',
          perm.canAskAgain ? [{ text: 'OK' }] : [{ text: 'Not now', style: 'cancel' }, { text: 'Open settings', onPress: () => Linking.openSettings() }],
        );
        return;
      }
      // The finger may have been lifted while the system dialog or recorder was starting.
      if (pending() === 'cancel') {
        reset();
        onHint?.('Hold the microphone to record');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      if (pending() === 'cancel') {
        reset();
        return;
      }
      recorder.record();
      setPhase(pending() === 'lock' ? 'locked' : 'recording');
      pendingRef.current = null;
    } catch {
      reset();
      onHint?.('Couldn’t start recording');
    }
  }, [onHint, recorder, reset, setPhase]);

  const lock = useCallback(() => {
    if (phaseRef.current === 'starting') pendingRef.current = 'lock';
    else if (phaseRef.current === 'recording') setPhase('locked');
  }, [setPhase]);

  /** Stops and returns the recording, or null when it was too short or failed. */
  const finish = useCallback(async (): Promise<VoiceRecording | null> => {
    const ph = phaseRef.current;
    if (ph === 'starting') {
      pendingRef.current = 'cancel';
      return null;
    }
    if (ph === 'stopped') {
      const r = resultRef.current;
      reset();
      return r;
    }
    if (ph !== 'recording' && ph !== 'locked') return null;
    stoppingRef.current = true;
    try {
      await recorder.stop();
    } catch {
      /* ignore */
    }
    const ms = Math.max(lastMsRef.current, recorder.currentTime * 1000);
    const result = buildResult(recorder.uri, ms);
    stoppingRef.current = false;
    setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    reset();
    if (!result) onHint?.('Hold the microphone to record a message');
    return result;
  }, [buildResult, onHint, recorder, reset]);

  const cancel = useCallback(async () => {
    const ph = phaseRef.current;
    if (ph === 'starting') {
      pendingRef.current = 'cancel';
      return;
    }
    if (ph === 'recording' || ph === 'locked') {
      stoppingRef.current = true;
      try {
        await recorder.stop();
      } catch {
        /* ignore */
      }
      stoppingRef.current = false;
      setAudioModeAsync({ allowsRecording: false }).catch(() => {});
    }
    reset();
  }, [recorder, reset]);

  return { phase, seconds, levels, start, lock, finish, cancel };
}
