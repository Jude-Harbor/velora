/**
 * Service contracts. The app talks ONLY to these interfaces (via `services` in ./index.ts).
 * Implementations live in ./supabase; calls are still a placeholder.
 *   - Auth / Profile / Settings / Status -> Node.js + Supabase (PostgreSQL)
 *   - Chat -> WebSocket transport with Signal Protocol E2EE (use an established implementation,
 *     never custom crypto). Message bodies would arrive as ciphertext and be decrypted here.
 *   - Calls -> WebRTC signalling.
 */
import type {
  AppSettings,
  CallMode,
  Conversation,
  ConversationSummary,
  ID,
  LinkedDevice,
  Message,
  NewMessageInput,
  NewStatusInput,
  Profile,
  StatusItem,
  User,
} from '@/types';

export type Unsubscribe = () => void;
export type Listener = () => void;

export interface AuthService {
  signUp(email: string, password: string): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<{ isNewUser: boolean }>;
  hasSession(): Promise<boolean>;
  completeSignIn(): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  getLinkedDevices(): Promise<LinkedDevice[]>;
}

export interface ProfileService {
  getMe(): Promise<Profile>;
  updateMe(
    patch: Partial<Pick<Profile, 'displayName' | 'username' | 'about' | 'avatarUri'>>,
  ): Promise<Profile>;
  isUsernameAvailable(username: string): Promise<boolean>;
  getContacts(): Promise<User[]>;
  /** Looks someone up by exact username and adds them to my contacts. */
  addContact(username: string): Promise<User>;
  subscribe(l: Listener): Unsubscribe;
}

export interface ChatService {
  getConversations(): Promise<ConversationSummary[]>;
  getMessages(conversationId: ID): Promise<Message[]>;
  sendMessage(conversationId: ID, input: NewMessageInput): Promise<Message>;
  editMessage(conversationId: ID, messageId: ID, text: string): Promise<void>;
  /** Removes the message from the conversation. */
  deleteMessage(conversationId: ID, messageId: ID): Promise<void>;
  toggleReaction(conversationId: ID, messageId: ID, emoji: string): Promise<void>;
  /** Tells the other members whether I'm typing. */
  setTyping(conversationId: ID, typing: boolean): void;
  markPlayed(conversationId: ID, messageId: ID): Promise<void>;
  markRead(conversationId: ID): Promise<void>;
  markUnread(conversationId: ID): Promise<void>;
  setPinned(conversationId: ID, pinned: boolean): Promise<void>;
  setMuted(conversationId: ID, muted: boolean): Promise<void>;
  getOrCreateDirect(userId: ID): Promise<Conversation>;
  createGroup(input: { name: string; memberIds: ID[]; imageUri?: string }): Promise<Conversation>;
  updateGroup(
    id: ID,
    patch: Partial<Pick<Conversation, 'name' | 'description' | 'imageUri'>>,
  ): Promise<void>;
  addMembers(id: ID, userIds: ID[]): Promise<void>;
  removeMember(id: ID, userId: ID): Promise<void>;
  setAdmin(id: ID, userId: ID, isAdmin: boolean): Promise<void>;
  leaveGroup(id: ID): Promise<void>;
  subscribe(l: Listener): Unsubscribe;
}

export interface StatusService {
  /** Only statuses younger than 24 hours are returned. */
  getStatuses(): Promise<StatusItem[]>;
  createStatus(input: NewStatusInput): Promise<StatusItem>;
  markViewed(statusId: ID): Promise<void>;
  deleteStatus(statusId: ID): Promise<void>;
  subscribe(l: Listener): Unsubscribe;
}

export interface SettingsService {
  get(): Promise<AppSettings>;
  update(patch: Partial<AppSettings>): Promise<void>;
  subscribe(l: Listener): Unsubscribe;
}

export interface CallState {
  phase: 'idle' | 'calling' | 'incoming' | 'connecting' | 'active' | 'ended';
  conversationId?: ID;
  peerId?: ID;
  video: boolean;
  muted: boolean;
  cameraOff: boolean;
  local?: MediaStream;
  remote?: MediaStream;
  startedAt?: number;
  /** Why the call ended. */
  message?: string;
}

/** One-to-one calls. */
export interface CallService {
  getState(): CallState;
  subscribe(listener: Listener): Unsubscribe;
  start(conversationId: ID, peerId: ID, video: boolean): Promise<unknown>;
  accept(): Promise<unknown>;
  /** Ends, declines or cancels. */
  hangup(): void;
  /** Clears a finished call. */
  dismiss(): void;
  toggleMute(): void;
  toggleCamera(): void;
}
