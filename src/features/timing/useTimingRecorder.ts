import { useEffect } from 'react';
import type { SimState } from '@/engine';
import { useCircuitStore } from '@/store/circuitStore';
import { useSimStore, type SimStoreState } from '@/store/simStore';
import { useTimingStore } from '@/store/timingStore';

/**
 * Checks if simulation state changed and records a timing sample.
 * Clears history when simulation reset is detected (tick decreases with the same lastSyncedKey).
 * Returns the updated simState.
 */
export function recordIfChanged(
  previousSimState: SimState | null,
  previousSyncedKey?: string | null,
  simStoreState: SimStoreState = useSimStore.getState(),
): SimState | null {
  try {
    const { simState, compiled, lastSyncedKey } = simStoreState;
    if (!simState || !compiled) {
      return simState;
    }

    const prevKey = previousSyncedKey !== undefined ? previousSyncedKey : lastSyncedKey;
    if (
      previousSimState !== null &&
      lastSyncedKey !== null &&
      lastSyncedKey === prevKey &&
      simState.tick < previousSimState.tick
    ) {
      useTimingStore.getState().clear();
    }

    if (simState !== previousSimState) {
      const circuit = useCircuitStore.getState().circuit;
      useTimingStore.getState().record(circuit, compiled, simState);
    }

    return simState;
  } catch {
    return previousSimState;
  }
}

/**
 * Mounts a subscription to simStore that automatically records samples
 * into useTimingStore when the simulation state advances.
 */
export function useTimingRecorder() {
  useEffect(() => {
    let prevSimState = useSimStore.getState().simState;
    let prevSyncedKey = useSimStore.getState().lastSyncedKey;

    const unsubscribe = useSimStore.subscribe((state) => {
      prevSimState = recordIfChanged(prevSimState, prevSyncedKey, state);
      prevSyncedKey = state.lastSyncedKey;
    });

    return unsubscribe;
  }, []);
}
