import { File } from 'expo-file-system';
import type { FileData } from './readFile';

/** A picked or recorded file, or a remote one (when forwarding). */
export async function readFile(uri: string): Promise<FileData> {
  if (/^https?:/.test(uri)) return { data: await (await fetch(uri)).arrayBuffer() };
  return { data: await new File(uri).arrayBuffer() };
}
