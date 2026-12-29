/** React Native's Alert does nothing in a browser. */
export function notify(title: string, message: string) {
  window.alert(`${title}\n\n${message}`);
}
