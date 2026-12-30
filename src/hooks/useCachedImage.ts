import { useEffect, useState } from 'react';
import { keepImage, storedImage } from '@/lib/media';

/** The address to show a photo from: the copy on this device when there is one. */
export function useCachedImage(id: string, uri: string | undefined, received: boolean) {
  const remote = !!uri && /^https?:/.test(uri);
  const [loaded, setLoaded] = useState<{ id: string; uri: string }>();

  useEffect(() => {
    if (!remote || !uri) return;
    let active = true;
    // If keeping a copy fails, show it straight from the server.
    keepImage(id, uri, received)
      .catch(() => uri)
      .then((local) => active && setLoaded({ id, uri: local }));
    return () => {
      active = false;
    };
    // A renewed link to the same photo doesn't need another download.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, remote, received]);

  if (!remote) return uri;
  return storedImage(id) ?? (loaded?.id === id ? loaded.uri : undefined);
}
