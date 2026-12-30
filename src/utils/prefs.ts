/** Choices that belong to this device rather than the account. */
import '@/lib/sessionStorage';
import { useSyncExternalStore } from 'react';
import { Emitter } from '@/services/emitter';

const DEFAULTS = { enterSends: false, saveToGallery: true };
type Prefs = typeof DEFAULTS;

const KEY = 'velora-prefs';
const emitter = new Emitter();
let current: Prefs | undefined;

export function getPrefs(): Prefs {
  if (!current) {
    current = { ...DEFAULTS };
    try {
      Object.assign(current, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    } catch {
      /* use the defaults */
    }
  }
  return current;
}

export function setPrefs(patch: Partial<Prefs>) {
  current = { ...getPrefs(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* kept for this session only */
  }
  emitter.emit();
}

export const usePrefs = () => useSyncExternalStore(emitter.subscribe, getPrefs, () => DEFAULTS);
