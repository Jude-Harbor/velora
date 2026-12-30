import type { Message } from '@/types';

/** One line standing in for a message in lists, replies and quotes. */
export function previewOf(m: Message): string {
  if (m.kind === 'image') return '📷 Photo';
  if (m.kind === 'voice') return '🎤 Voice message';
  if (m.kind === 'file') return `📎 ${m.fileName ?? 'File'}`;
  if (m.kind === 'sticker') return '💟 Sticker';
  if (m.kind === 'screenshot') return '📸 Screenshot taken';
  return m.text;
}
