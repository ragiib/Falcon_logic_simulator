import { beforeEach, describe, expect, it } from 'vitest';
import { createChipDefinition, registerChip } from '@/engine';
import { halfAdderSource, wrapChipCircuit } from '@/engine/chips/chipTestUtils';
import type { Circuit } from '@/model';
import { type StorageLike, saveAutosave } from './circuitLibrary';
import { useCircuitStore } from './circuitStore';
import { usePersistenceStore } from './persistenceStore';
import { useSimStore } from './simStore';

class MockStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

describe('persistenceStore with custom chips', () => {
  const haRes = createChipDefinition(halfAdderSource(), 'Persist HA Chip');
  if (!haRes.ok) throw new Error(haRes.error);
  const haChip = haRes.chip;
  registerChip(haChip);

  beforeEach(() => {
    usePersistenceStore.setState({ currentLibraryId: null, savedSnapshot: null });
    useSimStore.setState({ mode: 'instant', running: false, clockRunning: false });
  });

  it('round-trips a chip circuit through saveCurrent and openFromLibrary with isDirty false', () => {
    const storage = new MockStorage();
    const wrapped = wrapChipCircuit(haChip, 'ha1', [true, true], { name: 'Saved HA Circuit' });
    const circuitWithChips: Circuit = { ...wrapped.circuit, chips: [haChip] };

    useCircuitStore.getState().replaceCircuit(circuitWithChips);
    const saveRes = usePersistenceStore.getState().saveCurrent(storage);
    expect(saveRes.ok).toBe(true);
    if (!saveRes.ok) return;

    expect(usePersistenceStore.getState().isDirty()).toBe(false);

    usePersistenceStore.getState().startNew();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0);

    const openRes = usePersistenceStore.getState().openFromLibrary(storage, saveRes.id);
    expect(openRes).toEqual({ ok: true, warnings: [] });
    expect(useCircuitStore.getState().circuit).toEqual(circuitWithChips);
    expect(usePersistenceStore.getState().isDirty()).toBe(false);
  });

  it('round-trips a chip circuit through saveAutosave and restoreFromAutosave', () => {
    const storage = new MockStorage();
    const wrapped = wrapChipCircuit(haChip, 'ha1', [false, true], { name: 'Autosaved HA Circuit' });
    const circuitWithChips: Circuit = { ...wrapped.circuit, chips: [haChip] };

    expect(saveAutosave(storage, circuitWithChips, 1234)).toEqual({ ok: true });
    usePersistenceStore.getState().startNew();

    const restored = usePersistenceStore.getState().restoreFromAutosave(storage);
    expect(restored).toEqual({ restored: true, warnings: [] });
    expect(useCircuitStore.getState().circuit).toEqual(circuitWithChips);
  });
});
