import { getBrowserStorage, useChipStore } from '@/store';

let initialized = false;

export function useChipsInit() {
  if (!initialized) {
    initialized = true;
    try {
      useChipStore.getState().init(getBrowserStorage());
    } catch {
      // Defensive: ignore storage failures
    }
  }
}
