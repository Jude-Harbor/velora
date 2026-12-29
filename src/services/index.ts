import type {
  AuthService,
  CallService,
  ChatService,
  ProfileService,
  SettingsService,
  StatusService,
} from './interfaces';
import { calls } from './calls';
import { supabaseAuth } from './supabase/auth';
import { supabaseChat } from './supabase/chat';
import { supabaseProfile } from './supabase/profile';
import { supabaseSettings } from './supabase/settings';
import { supabaseStatus } from './supabase/status';

export interface Services {
  auth: AuthService;
  profile: ProfileService;
  chat: ChatService;
  status: StatusService;
  settings: SettingsService;
  calls: CallService;
}

/** Single composition point for the app's backends. */
export const services: Services = { auth: supabaseAuth, profile: supabaseProfile, chat: supabaseChat, status: supabaseStatus, settings: supabaseSettings, calls };

export * from './interfaces';
