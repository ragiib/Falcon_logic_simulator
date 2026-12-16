import { beforeEach, describe, expect, it } from 'vitest';
import { createChipDefinition, hasComponent, chipTypeOf } from '@/engine';
import { halfAdderSource, passthroughSource } from '@/engine/chips/chipTestUtils';
import type { StorageLike } from './circuitLibrary';
import { useChipStore } from './chipStore';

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

describe('useChipStore', () => {
  beforeEach(() => {
    useChipStore.setState({ chips: [], version: 0 });
  });

  it('addChip registers and lists with storage, incrementing version', () => {
    const storage = new MockStorage();
    const ha = createChipDefinition(halfAdderSource(), 'Store HA Chip');
    if (!ha.ok) throw new Error(ha.error);

    expect(useChipStore.getState().version).toBe(0);
    const res = useChipStore.getState().addChip(storage, ha.chip);
    expect(res).toEqual({ ok: true });

    const state = useChipStore.getState();
    expect(state.version).toBe(1);
    expect(state.chips).toHaveLength(1);
    expect(state.chips[0]?.id).toBe(ha.chip.id);
    expect(state.chips[0]?.name).toBe('Store HA Chip');
    expect(hasComponent(chipTypeOf(ha.chip.id))).toBe(true);
  });

  it('addChip with null storage registers for the session only and returns ok', () => {
    const pass = createChipDefinition(passthroughSource(), 'Session Only Chip');
    if (!pass.ok) throw new Error(pass.error);

    const res = useChipStore.getState().addChip(null, pass.chip);
    expect(res).toEqual({ ok: true });
    expect(hasComponent(chipTypeOf(pass.chip.id))).toBe(true);
    expect(useChipStore.getState().chips).toEqual([]);
    expect(useChipStore.getState().version).toBe(1);
  });

  it('removeChip removes a chip from the list and increments version', () => {
    const storage = new MockStorage();
    const pass = createChipDefinition(passthroughSource(), 'Removable Store Chip');
    if (!pass.ok) throw new Error(pass.error);

    useChipStore.getState().addChip(storage, pass.chip);
    expect(useChipStore.getState().chips).toHaveLength(1);
    const vBefore = useChipStore.getState().version;

    const rmRes = useChipStore.getState().removeChip(storage, pass.chip.id);
    expect(rmRes).toEqual({ ok: true });
    expect(useChipStore.getState().chips).toEqual([]);
    expect(useChipStore.getState().version).toBe(vBefore + 1);
  });

  it('init is idempotent and does not throw on null storage', () => {
    expect(() => useChipStore.getState().init(null)).not.toThrow();
    expect(useChipStore.getState().version).toBe(0);

    const storage = new MockStorage();
    const pass = createChipDefinition(passthroughSource(), 'Init Chip');
    if (!pass.ok) throw new Error(pass.error);
    useChipStore.getState().addChip(storage, pass.chip);

    useChipStore.setState({ chips: [], version: 0 });
    useChipStore.getState().init(storage);
    expect(useChipStore.getState().chips).toHaveLength(1);
    expect(useChipStore.getState().version).toBe(1);

    useChipStore.getState().init(storage);
    expect(useChipStore.getState().chips).toHaveLength(1);
    expect(useChipStore.getState().version).toBe(2);
  });
});
