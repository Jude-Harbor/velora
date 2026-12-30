/**
 * Building blocks for end-to-end encryption (see docs/ENCRYPTION.md). NOT wired into the app yet.
 *
 * Only standard WebCrypto primitives are used (PBKDF2-SHA256, AES-256-GCM); web only.
 *
 *   passphrase --PBKDF2--> wrapping key --protects--> backup key --protects--> one content key per message
 *
 * The content key travels to other members inside an MLS message. A copy protected by my backup key is kept on
 * the server, so a new browser can read old messages after the passphrase is entered.
 */
export type Bytes = Uint8Array<ArrayBuffer>;

/** What the server stores. None of it reveals the backup key without the passphrase. */
export interface KeyBackup {
  version: 1;
  salt: string;
  iterations: number;
  wrappedKey: string;
}

export const MIN_PASSPHRASE = 12;
const ITERATIONS = 600_000;
const IV_BYTES = 12;

const utf8 = (s: string): Bytes => new TextEncoder().encode(s) as Bytes;
const random = (n: number): Bytes => crypto.getRandomValues(new Uint8Array(n));
export const toBase64 = (b: Uint8Array) => btoa(Array.from(b, (x) => String.fromCharCode(x)).join(''));
export const fromBase64 = (s: string): Bytes => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** AES-GCM with a fresh IV, returned as iv || ciphertext. `context` must match when opening. */
async function encrypt(key: CryptoKey, data: Bytes, context: string): Promise<Bytes> {
  const iv = random(IV_BYTES);
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: utf8(context) }, key, data);
  const out = new Uint8Array(IV_BYTES + sealed.byteLength);
  out.set(iv);
  out.set(new Uint8Array(sealed), IV_BYTES);
  return out;
}

async function decrypt(key: CryptoKey, box: Bytes, context: string): Promise<Bytes> {
  const params = { name: 'AES-GCM', iv: box.slice(0, IV_BYTES), additionalData: utf8(context) };
  return new Uint8Array(await crypto.subtle.decrypt(params, key, box.slice(IV_BYTES)));
}

/** Non-extractable: page scripts can use the key but can't read its bytes back out. */
const aesKey = (raw: Bytes) => crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function wrappingKey(passphrase: string, salt: Bytes, iterations: number) {
  const material = await crypto.subtle.importKey('raw', utf8(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

async function protect(raw: Bytes, passphrase: string): Promise<KeyBackup> {
  if (passphrase.length < MIN_PASSPHRASE) throw new Error(`Use at least ${MIN_PASSPHRASE} characters.`);
  const salt = random(16);
  const key = await wrappingKey(passphrase, salt, ITERATIONS);
  return { version: 1, salt: toBase64(salt), iterations: ITERATIONS, wrappedKey: toBase64(await encrypt(key, raw, 'velora:backup:v1')) };
}

async function reveal(backup: KeyBackup, passphrase: string): Promise<Bytes> {
  // The record comes from the server: don't let it weaken the key derivation.
  if (backup.version !== 1 || !(backup.iterations >= ITERATIONS)) throw new Error('Unsupported key backup.');
  const key = await wrappingKey(passphrase, fromBase64(backup.salt), backup.iterations);
  try {
    return await decrypt(key, fromBase64(backup.wrappedKey), 'velora:backup:v1');
  } catch {
    throw new Error('Wrong passphrase.');
  }
}

export async function createBackup(passphrase: string) {
  const raw = random(32);
  return { backup: await protect(raw, passphrase), key: await aesKey(raw) };
}

export async function unlockBackup(backup: KeyBackup, passphrase: string) {
  return aesKey(await reveal(backup, passphrase));
}

/** Same backup key under a new passphrase, so old messages stay readable. */
export async function changePassphrase(backup: KeyBackup, oldPassphrase: string, newPassphrase: string) {
  return protect(await reveal(backup, oldPassphrase), newPassphrase);
}

const messageContext = (conversationId: string, messageId: string) => `velora:message:v1:${conversationId}:${messageId}`;

/** Encrypts one message or file under its own random key. The ids stop the server moving it elsewhere. */
export async function sealContent(data: Bytes, conversationId: string, messageId: string) {
  const contentKey = random(32);
  return { contentKey, box: await encrypt(await aesKey(contentKey), data, messageContext(conversationId, messageId)) };
}

export async function openContent(box: Bytes, contentKey: Bytes, conversationId: string, messageId: string) {
  return decrypt(await aesKey(contentKey), box, messageContext(conversationId, messageId));
}

export function saveContentKey(backupKey: CryptoKey, contentKey: Bytes, conversationId: string, messageId: string) {
  return encrypt(backupKey, contentKey, `key:${messageContext(conversationId, messageId)}`);
}

export function loadContentKey(backupKey: CryptoKey, saved: Bytes, conversationId: string, messageId: string) {
  return decrypt(backupKey, saved, `key:${messageContext(conversationId, messageId)}`);
}
