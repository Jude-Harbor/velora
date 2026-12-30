/** Browser notifications, shown while a VELORA tab is open but not in front. */
export async function askToNotify() {
  if (typeof Notification === 'undefined' || Notification.permission !== 'default') return;
  // Browsers only let a page ask after a click.
  window.addEventListener('pointerdown', () => void Notification.requestPermission(), { once: true });
}

export function systemNotify(title: string, body: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    new Notification(title, { body, icon: '/favicon.ico', tag: title });
  } catch {
    /* some phone browsers only notify from a service worker */
  }
}
