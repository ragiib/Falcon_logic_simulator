import { beforeEach, describe, expect, it, vi } from 'vitest';
import { chipTypeOf, createChipDefinition, registerChip } from '@/engine';
import {
  comp,
  halfAdderSource,
  passthroughSource,
  w,
  wrapChipCircuit,
} from '@/engine/chips/chipTestUtils';
import { CURRENT_SCHEMA_VERSION, type Circuit, serializeCircuit } from '@/model';
import type { StorageLike } from './circuitLibrary';

let mockedBrowserStorage: StorageLike | null = null;

vi.mock('./circuitLibrary', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./circuitLibrary')>();
  return {
    ...actual,
    getBrowserStorage: () => mockedBrowserStorage,
  };
});

import { saveAutosave, saveCircuit } from './circuitLibrary';
import { useChipStore } from './chipStore';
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
    mockedBrowserStorage = null;
    useChipStore.setState({ chips: [], version: 0 });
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
    expect(useChipStore.getState().chips.some((c) => c.id === haChip.id)).toBe(true);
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

  it('restores deleted dependency and nested chip to My chips on restoreFromAutosave', () => {
    const storage = new MockStorage();
    const chipARes = createChipDefinition(passthroughSource(), 'Persist Nested A');
    if (!chipARes.ok) throw new Error(chipARes.error);
    const chipA = chipARes.chip;
    expect(useChipStore.getState().addChip(storage, chipA).ok).toBe(true);

    const chipBRes = createChipDefinition(
      {
        components: [
          comp('sw', 'inputSwitch', 0, 0, undefined, 'In'),
          comp('u', chipTypeOf(chipA.id), 160, 0, {}),
          comp('led', 'outputLed', 320, 0, undefined, 'Out'),
        ],
        wires: [w('w1', 'sw.out', 'u.i0'), w('w2', 'u.o0', 'led.in')],
      },
      'Persist Nested B',
    );
    if (!chipBRes.ok) throw new Error(chipBRes.error);
    const chipB = chipBRes.chip;
    expect(useChipStore.getState().addChip(storage, chipB).ok).toBe(true);

    const wrapped = wrapChipCircuit(chipB, 'b1', [true], { name: 'Nested B Circuit' });
    const circuitWithNested: Circuit = { ...wrapped.circuit, chips: [chipA, chipB] };

    useCircuitStore.getState().replaceCircuit(circuitWithNested);
    expect(usePersistenceStore.getState().saveCurrent(storage).ok).toBe(true);
    expect(saveAutosave(storage, circuitWithNested, 5678).ok).toBe(true);

    // Delete dependency A from chip library
    expect(useChipStore.getState().removeChip(storage, chipA.id).ok).toBe(true);
    expect(useChipStore.getState().chips.some((c) => c.id === chipA.id)).toBe(false);

    usePersistenceStore.getState().startNew();
    const restored = usePersistenceStore.getState().restoreFromAutosave(storage);
    expect(restored).toEqual({ restored: true, warnings: [] });

    const chipIds = useChipStore.getState().chips.map((c) => c.id);
    expect(chipIds).toContain(chipA.id);
    expect(chipIds).toContain(chipB.id);
  });

  it('adds chips from importFromText to the chip library list when missing', () => {
    const storage = new MockStorage();
    mockedBrowserStorage = storage;

    const importedRes = createChipDefinition(passthroughSource(), 'Import Refresh Chip');
    if (!importedRes.ok) throw new Error(importedRes.error);
    const importedChip = importedRes.chip;

    const wrapped = wrapChipCircuit(importedChip, 'imp1', [false], { name: 'Imported Chip Circ' });
    const text = serializeCircuit({ ...wrapped.circuit, chips: [importedChip] });

    const res = usePersistenceStore.getState().importFromText(text);
    expect(res).toEqual({ ok: true, warnings: [] });
    expect(useChipStore.getState().chips.some((c) => c.id === importedChip.id)).toBe(true);
  });

  it('refreshes the chip list on openFromLibrary even when chipStore starts empty', () => {
    const storage = new MockStorage();
    const wrapped = wrapChipCircuit(haChip, 'ha1', [true, false], { name: 'Open Refresh' });
    const circuitWithChip: Circuit = { ...wrapped.circuit, chips: [haChip] };

    const saved = saveCircuit(storage, circuitWithChip);
    expect(saved.ok).toBe(true);
    if (!saved.ok) return;

    useChipStore.setState({ chips: [], version: 0 });
    expect(usePersistenceStore.getState().openFromLibrary(storage, saved.id)).toEqual({
      ok: true,
      warnings: [],
    });
    expect(useChipStore.getState().chips.some((c) => c.id === haChip.id)).toBe(true);
  });

  it('does not throw when storage.setItem fails during chip sync', () => {
    const wrapped = wrapChipCircuit(haChip, 'ha1', [true, false], { name: 'Throw Sync' });
    const circuitWithChip: Circuit = { ...wrapped.circuit, chips: [haChip] };
    const text = serializeCircuit(circuitWithChip);

    const backing = new MockStorage();
    expect(saveAutosave(backing, circuitWithChip, 100).ok).toBe(true);
    const saved = saveCircuit(backing, circuitWithChip);
    if (!saved.ok) throw new Error(saved.error);

    const throwingSetStorage: StorageLike = {
      getItem: (key) => backing.getItem(key),
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };
    mockedBrowserStorage = throwingSetStorage;

    expect(() => usePersistenceStore.getState().importFromText(text)).not.toThrow();
    expect(() =>
      usePersistenceStore.getState().openFromLibrary(throwingSetStorage, saved.id),
    ).not.toThrow();
    expect(() =>
      usePersistenceStore.getState().restoreFromAutosave(throwingSetStorage),
    ).not.toThrow();
    expect(CURRENT_SCHEMA_VERSION).toBe(1);
  });
});
