# VELORA

Conversations, without compromise. Android-first React Native (Expo SDK 58, Expo Router, TypeScript) messaging app; web is the current target.

**Status: web app on Supabase.** Accounts, chats, media and statuses are stored on your Supabase project and synced live. Messages are not end-to-end encrypted (plan: `docs/ENCRYPTION.md`). One-to-one voice and video calls, typing indicators and video statuses work on the web.

## Supabase setup

1. Create a project at https://supabase.com/dashboard.
2. In **SQL Editor**, paste all of `supabase/schema.sql` and run it once.
Then run `supabase/002_deletes_typing_calls.sql` the same way (deletion notices, typing, calls).
3. "Confirm email" (Authentication -> Sign In / Providers -> Email) is on by default: new users must click a link first, and the built-in mailer only sends a few per hour. Turn it off for testing, or set up your own SMTP before inviting people.
4. Copy `.env.example` to `.env.local` and fill in the Project URL and **publishable** key. Never use the secret / service_role key.

To try messaging, create two accounts (one in a private window), then in **New conversation** add the other person by username.

## Calls

Calls connect the two browsers directly (WebRTC) using Google's public STUN server to find a route. Some mobile and
office networks need a relay (TURN): set `EXPO_PUBLIC_TURN_URL`, `EXPO_PUBLIC_TURN_USERNAME` and
`EXPO_PUBLIC_TURN_CREDENTIAL` from a TURN provider. Several addresses can be comma-separated. If your provider gives an address that returns a server list instead,
set `EXPO_PUBLIC_TURN_API_URL`. The phone build needs the same variables. These end up in the public JavaScript. A call only rings while the
other person has the site open. Browsers can't detect screenshots or screen recording, so there are no notices for them.

## Deploy to Render

`render.yaml` describes a static site.

1. Push this folder to a GitHub repository.
2. In Render choose **New -> Blueprint** and select the repository.
3. When asked, enter `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Both end up in the public JavaScript, which is expected for the publishable key only.
4. After the first deploy, set the Render address as **Site URL** in Supabase (Authentication -> URL Configuration), so confirmation emails link back to the site.

Changing a variable needs a new deploy, because values are built into the site.

## Run

```
npm install
npx expo start --web
npm run typecheck
```

## Layout

- `src/app` – Expo Router screens (tabs: Chats, Groups, Profile; chat, group, contact, status, call, settings, auth)
- `src/components` – reusable UI (AppHeader, BottomNavigation, Avatar, ConversationTile, MessageBubble, MessageComposer, …)
- `src/theme` – palette, tokens, light/dark/system ThemeProvider
- `src/services` – `interfaces.ts` (contracts), `supabase/` (backend), composed in `index.ts`; database schema in `supabase/schema.sql`
- `src/hooks/AppData.tsx` – app-wide data provider fed by the services
- `src/types` – shared domain types

## Still to build

End-to-end encryption (see `docs/ENCRYPTION.md`; never custom crypto) and group calls. Screens do not import backends directly. Never store passwords or private keys in `src/services/storage.ts`.

## Database updates
Run `supabase/002_deletes_typing_calls.sql`, then `supabase/003_social_features.sql`, once each in the SQL Editor.
Filters are public to everyone signed in; delete unwanted ones from the `filters` table. Screenshot notices need the
Android app on Android 14 or newer. Notifications only arrive while VELORA is running.
