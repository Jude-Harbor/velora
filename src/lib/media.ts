/** Photos on phones: kept in the app's own storage so they download once, and copied to the gallery. */
import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { Asset, requestPermissionsAsync } from 'expo-media-library';
import { getPrefs } from '@/utils/prefs';

const MAX_WIDTH = 1600;
const folder = () => new Directory(Paths.document, 'photos');
const fileFor = (id: string) => new File(folder(), `${id}.jpg`);
const downloads = new Map<string, Promise<string>>();

export async function saveImage(uri: string): Promise<void> {
  const permission = await requestPermissionsAsync(true);
  if (!permission.granted) throw new Error('Allow photo access to save pictures.');
  let local = uri;
  if (/^https?:/.test(uri)) local = (await File.downloadFileAsync(uri, new File(Paths.cache, `save-${Date.now()}.jpg`))).uri;
  await Asset.create(local);
}

/** The on-device copy of a photo if we already have it. */
export function storedImage(id: string): string | undefined {
  const file = fileFor(id);
  return file.exists ? file.uri : undefined;
}

/** Downloads a photo once. `received` photos also go to the gallery, unless turned off in Settings. */
export function keepImage(id: string, url: string, received: boolean): Promise<string> {
  let job = downloads.get(id);
  if (!job) {
    job = (async () => {
      const stored = storedImage(id);
      if (stored) return stored;
      folder().create({ idempotent: true, intermediates: true });
      // Download under another name so a half-finished file is never mistaken for the photo.
      const part = new File(folder(), `${id}.part`);
      if (part.exists) part.delete();
      await File.downloadFileAsync(url, part);
      await part.move(fileFor(id));
      const uri = fileFor(id).uri;
      if (received && getPrefs().saveToGallery) await saveImage(uri).catch(() => {});
      return uri;
    })();
    downloads.set(id, job);
    job.catch(() => downloads.delete(id));
  }
  return job;
}

export function forgetImage(id: string) {
  downloads.delete(id);
  const file = fileFor(id);
  if (file.exists) file.delete();
}

export function forgetAllImages() {
  downloads.clear();
  if (folder().exists) folder().delete();
}

/** Smaller uploads mean faster sending and loading. */
export async function shrinkImage(uri: string, maxWidth = MAX_WIDTH, format: 'jpeg' | 'png' = 'jpeg'): Promise<string> {
  if (/\.gif($|\?)/i.test(uri)) return uri;
  try {
    let image = await ImageManipulator.manipulate(uri).renderAsync();
    if (image.width > maxWidth) image = await ImageManipulator.manipulate(uri).resize({ width: maxWidth }).renderAsync();
    return (await image.saveAsync({ compress: 0.7, format: format === 'png' ? SaveFormat.PNG : SaveFormat.JPEG })).uri;
  } catch {
    return uri;
  }
}
