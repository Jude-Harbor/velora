/** The browser's own calling API. The phone version is in webrtc.ts. */
export const webrtcAvailable = () => typeof RTCPeerConnection !== 'undefined' && !!navigator.mediaDevices;
export const createPeer = (config: RTCConfiguration) => new RTCPeerConnection(config);
export const getUserMedia = (constraints: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(constraints);
