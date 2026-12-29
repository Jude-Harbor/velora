import './sessionStorage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

/** False until the two variables are set (.env.local locally, environment variables on the host). */
export const supabaseConfigured = !!url && !!key;

let client: SupabaseClient | undefined;
export function db(): SupabaseClient {
  if (!url || !key) throw new Error('Supabase is not configured. See .env.example.');
  client ??= createClient(url, key, {
    auth: { storage: typeof localStorage === 'undefined' ? undefined : localStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  return client;
}
