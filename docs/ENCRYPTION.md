# End-to-end encryption plan

**Status: started, not active.** Messages are currently readable by whoever runs the Supabase project.

## Goal
The server stores only ciphertext for message text, photos and voice notes. Keys stay on users' devices.

## Protocol
MLS (RFC 9420): one group per conversation (direct chats included), several devices per person, keys rotate when
members change. No home-made cryptography.

| Library | Notes (checked December 2026) |
| --- | --- |
| `ts-mls` (TypeScript) | Runs in browsers, MIT. Its README says it has **not** had a formal security audit. |
| `openmls` (Rust to WASM) | Widely used, MIT. Its WASM target is built in CI but not tested; needs a Rust toolchain. |

Proposed: start with `ts-mls` behind one small `crypto/` interface so it can be swapped. Get an independent review
before describing VELORA as secure.

## Recovery: passphrase backup (decided)

Each message or file gets its own random key, sent to the other members inside an MLS message. A copy of that key,
locked with the user's backup key, is stored on the server. The backup key is itself locked with a passphrase
(PBKDF2-SHA256, 600,000 iterations, at least 12 characters). A new browser asks for the passphrase and can then read
old messages. A forgotten passphrase means the history is lost, and anyone who learns it and gets the stored data
can read that user's messages.

## Progress
- [x] `ts-mls` 2.1.0 tried outside the app: two devices of one person both read a group message. It also needs
      `@noble/hashes` 2.5.1 installed. Member removal and saving group state across reloads are not yet tried.
- [x] `src/crypto/e2ee.ts`: passphrase backup and per-message sealing, tested with `npm test`. **Not used by the app yet.**

## Remaining steps
1. Passphrase setup and unlock screens; `key_backups` and `message_keys` tables.
2. Device keys in IndexedDB, a `devices` table, and checking who each key belongs to.
3. MLS groups: publish key packages, deliver Welcome and Commit messages in order through the database.
4. Encrypt message bodies; decrypt on the device; build list previews locally. Editing and deleting must also
   replace or remove the stored keys.
5. Encrypt attachments.
6. Safety codes so two people can verify each other's devices.

## Limits that remain
The server still sees who talks to whom and when. A web app receives its code from the server on each visit, so
whoever controls hosting could ship altered code. Group names, profiles, statuses and calls' signalling are outside
this first version.
