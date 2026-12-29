import React, { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { AudioPlayer, createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import { services } from '@/services';
import type { Message } from '@/types';

export const PLAYBACK_RATES = [1, 1.5, 2] as const;
export type PlaybackRate = (typeof PLAYBACK_RATES)[number];

export interface VoiceMessageState {
  active: boolean;
  playing: boolean;
  position: number;
  duration: number;
  rate: PlaybackRate;
  error: boolean;
}

interface Snapshot extends VoiceMessageState {
  activeId: string | null;
}

const idleView = (rate: PlaybackRate): VoiceMessageState => ({ active: false, playing: false, position: 0, duration: 0, rate, error: false });
const IDLE_VIEWS: Record<number, VoiceMessageState> = { 1: idleView(1), 1.5: idleView(1.5), 2: idleView(2) };

/**
 * One audio player shared by every voice message in a conversation, so only one message can play at a
 * time. State lives outside React and each message subscribes to just its own slice, so a progress tick
 * only re-renders the message that is playing.
 */
export class VoicePlayerStore {
  private player: AudioPlayer | null = null;
  private sub: { remove: () => void } | null = null;
  private listeners = new Set<() => void>();
  private snap: Snapshot = { ...IDLE_VIEWS[1], activeId: null };
  private rate: PlaybackRate = 1;
  private disposed = false;

  subscribe = (l: () => void) => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  /** Stable per message: the live snapshot for the active message, a shared constant for the rest. */
  getStateFor = (id: string): VoiceMessageState => (this.snap.activeId === id ? this.snap : IDLE_VIEWS[this.rate]);

  private set(patch: Partial<Snapshot>) {
    this.snap = { ...this.snap, ...patch };
    this.listeners.forEach((l) => l());
  }

  private ensurePlayer(): AudioPlayer {
    if (this.player) return this.player;
    const p = createAudioPlayer(null, { updateInterval: 100 });
    this.sub = p.addListener('playbackStatusUpdate', (s) => {
      if (this.disposed) return;
      if (s.didJustFinish) {
        // Rewind so the message can be replayed; keep it as the active (idle) message.
        this.set({ playing: false, position: 0 });
        p.seekTo(0).catch(() => {});
        return;
      }
      this.set({
        playing: s.playing,
        position: s.currentTime,
        duration: s.duration > 0 ? s.duration : this.snap.duration,
      });
    });
    this.player = p;
    return p;
  }

  /** Play (or pause, if it is the active message and playing) a voice message. */
  async toggle(message: Message) {
    if (this.disposed) return;
    if (!message.audioUri) {
      // The recording may be missing (failed download); say so instead of looking broken.
      this.set({ activeId: message.id, active: true, playing: false, position: 0, duration: message.durationSec ?? 0, error: true });
      return;
    }
    try {
      const p = this.ensurePlayer();
      if (this.snap.activeId === message.id) {
        if (this.snap.playing) p.pause();
        else p.play();
        return;
      }
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
      p.pause();
      p.replace({ uri: message.audioUri });
      p.setPlaybackRate(this.rate);
      this.set({ activeId: message.id, active: true, playing: false, position: 0, duration: message.durationSec ?? 0, error: false });
      p.play();
      if (!message.played) {
        const { id: meId } = await services.profile.getMe();
        if (message.senderId !== meId) services.chat.markPlayed(message.conversationId, message.id).catch(() => {});
      }
    } catch {
      this.set({ playing: false, error: true });
    }
  }

  cycleRate() {
    const next = PLAYBACK_RATES[(PLAYBACK_RATES.indexOf(this.rate) + 1) % PLAYBACK_RATES.length];
    this.rate = next;
    try {
      this.player?.setPlaybackRate(next);
    } catch {
      /* ignore */
    }
    this.set({ rate: next });
  }

  pause() {
    try {
      this.player?.pause();
    } catch {
      /* ignore */
    }
  }

  dispose() {
    this.disposed = true;
    this.sub?.remove();
    try {
      this.player?.remove();
    } catch {
      /* ignore */
    }
    this.player = null;
    this.listeners.clear();
  }
}

const Ctx = createContext<VoicePlayerStore | null>(null);

/** Scope a player to a conversation: it is released when the screen unmounts. Pauses when backgrounded. */
export function VoicePlayerProvider({ children }: { children: React.ReactNode }) {
  const store = useMemo(() => new VoicePlayerStore(), []);
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s !== 'active' && store.pause());
    return () => {
      sub.remove();
      store.dispose();
    };
  }, [store]);
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

/** Playback state for one message. Non-active messages get a shared constant, so they never re-render on ticks. */
export function useVoiceMessage(message: Message) {
  const store = useContext(Ctx);
  if (!store) throw new Error('useVoiceMessage must be used inside VoicePlayerProvider');
  const state = useSyncExternalStore(store.subscribe, () => store.getStateFor(message.id));
  return {
    state,
    toggle: () => store.toggle(message),
    cycleRate: () => store.cycleRate(),
  };
}
