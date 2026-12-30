import { useSyncExternalStore } from 'react';
import { services } from '@/services';

export function useCall() {
  return useSyncExternalStore(services.calls.subscribe, services.calls.getState, services.calls.getState);
}
