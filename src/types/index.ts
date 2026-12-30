export type ID = string;

export interface User {
  id: ID;
  displayName: string;
  username: string;
  about: string;
  avatarUri?: string;
  /** Used for the initials avatar background when there is no picture. */
  avatarColor?: string;
  online?: boolean;
  lastSeen?: number;
}

export interface Profile extends User {
  email: string;
}

export type DeliveryStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export interface Reaction {
  emoji: string;
  userIds: ID[];
}

export type MessageKind = 'text' | 'image' | 'voice' | 'file' | 'sticker' | 'screenshot';

export interface Message {
  id: ID;
  conversationId: ID;
  senderId: ID;
  kind: MessageKind;
  text: string;
  imageUri?: string;
  /** Local file URI of a recorded voice message. */
  audioUri?: string;
  /** Shared documents. */
  fileUri?: string;
  fileName?: string;
  fileSize?: number;
  /** 0..1 amplitude bars sampled while recording; used to draw the waveform. */
  waveform?: number[];
  durationSec?: number;
  /** Incoming voice messages: true once the user has played it. */
  played?: boolean;
  forwarded?: boolean;
  createdAt: number;
  editedAt?: number;
  deleted?: boolean;
  replyToId?: ID;
  status: DeliveryStatus;
  reactions: Reaction[];
}

export interface Conversation {
  id: ID;
  type: 'direct' | 'group';
  /** Everyone in the conversation, including the current user. */
  memberIds: ID[];
  adminIds: ID[];
  name?: string;
  description?: string;
  imageUri?: string;
  pinned: boolean;
  muted: boolean;
  unread: number;
  markedUnread?: boolean;
  typingUserIds: ID[];
  createdAt: number;
  updatedAt: number;
}

export interface StatusItem {
  id: ID;
  authorId: ID;
  kind: 'text' | 'photo' | 'video';
  text?: string;
  background?: string;
  mediaUri?: string;
  createdAt: number;
  viewerIds: ID[];
  audience: StatusAudience;
}

export type StatusAudienceMode = 'all' | 'only' | 'except';
export interface StatusAudience {
  mode: StatusAudienceMode;
  userIds: ID[];
}

export interface AppSettings {
  onlineVisibility: 'everyone' | 'contacts' | 'nobody';
  readReceipts: boolean;
  disappearingMessages: 'off' | '24h' | '7d' | '90d';
  blockedUserIds: ID[];
  notifyMessages: boolean;
  notifyGroups: boolean;
  notifyCalls: boolean;
  messagePreviews: boolean;
}

export type CallMode = 'incoming' | 'outgoing';

export interface LinkedDevice {
  id: ID;
  name: string;
  lastActive: number;
  current: boolean;
}

export type ConversationSummary = Conversation & { lastMessage?: Message };

export interface NewMessageInput {
  kind?: MessageKind;
  text?: string;
  imageUri?: string;
  audioUri?: string;
  fileUri?: string;
  fileName?: string;
  fileSize?: number;
  waveform?: number[];
  durationSec?: number;
  forwarded?: boolean;
  replyToId?: ID;
}

export interface NewStatusInput {
  kind: StatusItem['kind'];
  text?: string;
  background?: string;
  mediaUri?: string;
  audience: StatusAudience;
}
