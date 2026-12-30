import { Linking } from 'react-native';

/** Phones hand the link to the browser, which downloads or previews the file. */
export function openFile(uri: string, _name?: string) {
  Linking.openURL(uri).catch(() => {});
}
