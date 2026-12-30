import { createPeer, getUserMedia, webrtcAvailable } from '@/lib/webrtc';
import { userId } from './core';
import { onSignal, sendSignal, Signal } from './signals';
import type { CallService, CallState } from '../interfaces';
import { Emitter } from '../emitter';
import { uuid } from './core';

const RING_MS = 40_000;
const turn = process.env.EXPO_PUBLIC_TURN_URL;
const turnApi = process.env.EXPO_PUBLIC_TURN_API_URL;
const STUN: RTCIceServer = { urls: 'stun:stun.l.google.com:19302' };

/**
 * A relay (TURN) is what lets calls connect over mobile data; see the README. Either fixed credentials, or a
 * provider address that returns a list of servers.
 */
async function iceServers(): Promise<RTCIceServer[]> {
  if (turnApi) {
    try {
      const res = await fetch(turnApi, { signal: AbortSignal.timeout?.(5000) });
      if (res.ok) return [STUN, ...((await res.json()) as RTCIceServer[])];
    } catch {
      /* fall through to what we have */
    }
  }
  if (!turn) return [STUN];
  return [STUN, { urls: turn.split(',').map((u: string) => u.trim()), username: process.env.EXPO_PUBLIC_TURN_USERNAME, credential: process.env.EXPO_PUBLIC_TURN_CREDENTIAL }];
}

const IDLE: CallState = { phase: 'idle', video: false, muted: false, cameraOff: false };
let state: CallState = IDLE;
const emitter = new Emitter();
function set(patch: Partial<CallState>) {
  state = { ...state, ...patch };
  emitter.emit();
}

let callId = '';
let pc: RTCPeerConnection | undefined;
let offer: RTCSessionDescriptionInit | undefined;
/** Candidates that arrived before the other side's description. */
let early: RTCIceCandidateInit[] = [];
let ringTimer: ReturnType<typeof setTimeout> | undefined;
const tab = uuid();

function cleanup() {
  clearTimeout(ringTimer);
  state.local?.getTracks().forEach((t) => t.stop());
  pc?.close();
  pc = undefined;
  offer = undefined;
  early = [];
  callId = '';
}

function finish(message: string) {
  cleanup();
  set({ phase: 'ended', message, local: undefined, remote: undefined });
}

const send = (kind: Signal['kind'], payload: Record<string, unknown> = {}) =>
  state.peerId ? sendSignal(state.peerId, kind, { callId, ...payload }).catch(() => {}) : Promise.resolve();

async function media(video: boolean): Promise<MediaStream> {
  try {
    return await getUserMedia({ audio: true, video: video ? { facingMode: 'user' } : false });
  } catch {
    throw new Error(video ? 'Allow camera and microphone access to make video calls.' : 'Allow microphone access to make calls.');
  }
}

function connect(local: MediaStream, servers: RTCIceServer[]) {
  const peer = createPeer({ iceServers: servers });
  local.getTracks().forEach((t) => peer.addTrack(t, local));
  peer.addEventListener('icecandidate', (e) => {
    if (e.candidate) send('ice', { candidate: e.candidate.toJSON() });
  });
  peer.addEventListener('track', (e) => set({ remote: e.streams[0] }));
  peer.addEventListener('connectionstatechange', () => {
    if (peer !== pc) return;
    if (peer.connectionState === 'connected') {
      clearTimeout(ringTimer);
      set({ phase: 'active', startedAt: state.startedAt ?? Date.now() });
    } else if (peer.connectionState === 'failed') {
      send('hangup');
      finish('Couldn’t connect. One of the networks may block direct calls.');
    }
  });
  pc = peer;
  return peer;
}

async function flushCandidates() {
  for (const c of early.splice(0)) await pc?.addIceCandidate(c).catch(() => {});
}

onSignal(async (s) => {
  const id = s.payload.callId as string | undefined;
  if (!id) return;
  if (s.kind === 'offer') {
    if (!webrtcAvailable()) return;
    if (state.phase !== 'idle' && state.phase !== 'ended') {
      if (id !== callId) sendSignal(s.sender_id, 'busy', { callId: id }).catch(() => {});
      return;
    }
    cleanup();
    callId = id;
    offer = s.payload.sdp;
    set({ ...IDLE, phase: 'incoming', peerId: s.sender_id, conversationId: String(s.payload.conversationId), video: !!s.payload.video, startedAt: undefined, message: undefined });
    ringTimer = setTimeout(() => finish('Missed call'), RING_MS);
    return;
  }
  if (id !== callId) return;
  if (s.kind === 'answered-elsewhere') {
    if (s.payload.tab !== tab && state.phase === 'incoming') finish('Answered in another window');
    return;
  }
  // Only the person on the other end of this call may affect it.
  if (s.sender_id !== state.peerId) return;
  if (s.kind === 'answer' && pc && state.phase === 'calling') {
    set({ phase: 'connecting' });
    await pc.setRemoteDescription(s.payload.sdp);
    await flushCandidates();
  } else if (s.kind === 'ice') {
    if (pc?.remoteDescription) await pc.addIceCandidate(s.payload.candidate).catch(() => {});
    else early.push(s.payload.candidate);
  } else if (s.kind === 'busy') finish('They’re on another call');
  else if (s.kind === 'hangup') finish(state.phase === 'incoming' ? 'Missed call' : state.phase === 'calling' ? 'Call declined' : 'Call ended');
});

export const supabaseCalls: CallService = {
  getState: () => state,
  subscribe: emitter.subscribe,

  async start(conversationId, peerId, video) {
    if (state.phase !== 'idle' && state.phase !== 'ended') return;
    cleanup();
    state = IDLE;
    const id = uuid();
    callId = id;
    set({ phase: 'calling', conversationId, peerId, video, startedAt: undefined, message: undefined });
    try {
      if (!webrtcAvailable()) throw new Error('This device can’t make calls.');
      const [local, servers] = await Promise.all([media(video), iceServers()]);
      if (callId !== id) return local.getTracks().forEach((t) => t.stop()); // hung up while asking
      set({ local });
      const peer = connect(local, servers);
      await peer.setLocalDescription(await peer.createOffer());
      await sendSignal(peerId, 'offer', { callId: id, conversationId, video, sdp: peer.localDescription });
      ringTimer = setTimeout(() => {
        send('hangup');
        finish('No answer');
      }, RING_MS);
    } catch (e) {
      finish(e instanceof Error ? e.message : 'Couldn’t start the call.');
    }
  },

  async accept() {
    if (state.phase !== 'incoming' || !offer) return;
    const id = callId;
    const description = offer;
    clearTimeout(ringTimer);
    set({ phase: 'connecting' });
    try {
      const me = await userId();
      if (me) sendSignal(me, 'answered-elsewhere', { callId: id, tab }).catch(() => {});
      const [local, servers] = await Promise.all([media(state.video), iceServers()]);
      if (callId !== id) return local.getTracks().forEach((t) => t.stop());
      set({ local });
      const peer = connect(local, servers);
      await peer.setRemoteDescription(description);
      await peer.setLocalDescription(await peer.createAnswer());
      await send('answer', { sdp: peer.localDescription });
      await flushCandidates();
    } catch (e) {
      send('hangup');
      finish(e instanceof Error ? e.message : 'Couldn’t answer the call.');
    }
  },

  hangup() {
    if (state.phase === 'idle' || state.phase === 'ended') return;
    send('hangup');
    finish('Call ended');
  },
  dismiss() {
    if (state.phase === 'ended') set(IDLE);
  },
  toggleMute() {
    const muted = !state.muted;
    state.local?.getAudioTracks().forEach((t) => (t.enabled = !muted));
    set({ muted });
  },
  toggleCamera() {
    const cameraOff = !state.cameraOff;
    state.local?.getVideoTracks().forEach((t) => (t.enabled = !cameraOff));
    set({ cameraOff });
  },
};
