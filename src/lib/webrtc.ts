/** Same calls as the browser's API, provided by react-native-webrtc on phones. */
import { mediaDevices, RTCPeerConnection as NativePeer } from 'react-native-webrtc';

export const webrtcAvailable = () => true;
export const createPeer = (config: RTCConfiguration) => new NativePeer(config as never) as unknown as RTCPeerConnection;
export const getUserMedia = (constraints: MediaStreamConstraints) => mediaDevices.getUserMedia(constraints as never) as unknown as Promise<MediaStream>;
