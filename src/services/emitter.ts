import type { Listener, Unsubscribe } from './interfaces';

export class Emitter {
  private listeners = new Set<Listener>();
  subscribe = (l: Listener): Unsubscribe => {
    this.listeners.add(l);
    return () => {
      this.listeners.delete(l);
    };
  };
  emit() {
    this.listeners.forEach((l) => l());
  }
}
