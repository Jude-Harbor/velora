import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as e2ee from '../src/crypto/e2ee.ts';

const text = new TextEncoder().encode('meet at seven');
const pass = 'correct horse battery';

test('a new browser can read old messages with the passphrase', async () => {
  const { backup, key } = await e2ee.createBackup(pass);
  const { contentKey, box } = await e2ee.sealContent(text, 'c1', 'm1');
  const saved = await e2ee.saveContentKey(key, contentKey, 'c1', 'm1');

  // Everything below uses only what the server would hold, plus the passphrase.
  const restored = await e2ee.unlockBackup(JSON.parse(JSON.stringify(backup)), pass);
  const recovered = await e2ee.loadContentKey(restored, saved, 'c1', 'm1');
  assert.deepEqual(await e2ee.openContent(box, recovered, 'c1', 'm1'), text);
});

test('stored data does not contain the message or the keys', async () => {
  const { contentKey, box } = await e2ee.sealContent(text, 'c1', 'm1');
  assert.ok(!Buffer.from(box).includes('meet'));
  assert.ok(!Buffer.from(box).includes(Buffer.from(contentKey)));
});

test('wrong passphrase, short passphrase and weakened settings are refused', async () => {
  const { backup } = await e2ee.createBackup(pass);
  await assert.rejects(e2ee.unlockBackup(backup, 'wrong horse battery'), /Wrong passphrase/);
  await assert.rejects(e2ee.createBackup('short'), /at least 12/);
  await assert.rejects(e2ee.unlockBackup({ ...backup, iterations: 1 }, pass), /Unsupported/);
});

test('changing the passphrase keeps old messages readable', async () => {
  const { backup, key } = await e2ee.createBackup(pass);
  const saved = await e2ee.saveContentKey(key, new Uint8Array(32).fill(7), 'c1', 'm1');
  const next = await e2ee.changePassphrase(backup, pass, 'a different long phrase');
  await assert.rejects(e2ee.unlockBackup(next, pass));
  const restored = await e2ee.unlockBackup(next, 'a different long phrase');
  assert.equal((await e2ee.loadContentKey(restored, saved, 'c1', 'm1'))[0], 7);
});

test('tampering or moving a message to another chat is detected', async () => {
  const { contentKey, box } = await e2ee.sealContent(text, 'c1', 'm1');
  await assert.rejects(e2ee.openContent(box, contentKey, 'c2', 'm1'));
  await assert.rejects(e2ee.openContent(box, contentKey, 'c1', 'm2'));
  box[box.length - 1] ^= 1;
  await assert.rejects(e2ee.openContent(box, contentKey, 'c1', 'm1'));
});
