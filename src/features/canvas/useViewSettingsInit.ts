import { getBrowserStorage, useViewStore } from '@/store';

let initialized = false;

export function useViewSettingsInit() {
  if (!initialized) {
    initialized = true;
    try {
      useViewStore.getState().hydrate(getBrowserStorage());
    } catch {
      // Defensive: ignore storage failures
    }
  }
}
