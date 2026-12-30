import { File, Paths } from 'expo-file-system';

/** Turns the camera's data: address into a file the app can save and send. */
export async function photoFile(dataUrl: string): Promise<string> {
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  const file = new File(Paths.cache, `snap-${Date.now()}.jpg`);
  file.write(bytes);
  return file.uri;
}
