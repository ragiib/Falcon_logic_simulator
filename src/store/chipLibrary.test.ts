import { describe, expect, it } from 'vitest';
import {
  type ChipDefinition,
  chipTypeOf,
  computeChipId,
  createChipDefinition,
  hasComponent,
} from '@/engine';
import { comp, halfAdderSource, passthroughSource, w } from '@/engine/chips/chipTestUtils';
import type { StorageLike } from './circuitLibrary';
import {
  CHIP_LIBRARY_KEY,
  deleteChip,
  listChips,
  loadAllChips,
  registerStoredChips,
  saveChip,
} from './chipLibrary';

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

class ThrowingStorage implements StorageLike {
  getItem(_key: string): string | null {
    return null;
  }
  setItem(_key: string, _value: string): void {
    throw new Error('QuotaExceededError');
  }
  removeItem(_key: string): void {
    throw new Error('QuotaExceededError');
  }
}

describe('chipLibrary', () => {
  it('saves, lists (newest first), and loads chips round-trip', () => {
    const storage = new MockStorage();
    const ha = createChipDefinition(halfAdderSource(), 'Lib HA');
    const pass = createChipDefinition(passthroughSource(), 'Lib Pass');
    if (!ha.ok || !pass.ok) throw new Error('Failed to create test chips');

    expect(saveChip(storage, ha.chip, 100)).toEqual({ ok: true, id: ha.chip.id });
    expect(saveChip(storage, pass.chip, 200)).toEqual({ ok: true, id: pass.chip.id });

    const summaries = listChips(storage);
    expect(summaries).toEqual([
      { id: pass.chip.id, name: 'Lib Pass', inputs: 1, outputs: 1, savedAt: 200 },
      { id: ha.chip.id, name: 'Lib HA', inputs: 2, outputs: 2, savedAt: 100 },
    ]);

    const loaded = loadAllChips(storage);
    expect(loaded).toHaveLength(2);
    expect(loaded).toContainEqual(ha.chip);
    expect(loaded).toContainEqual(pass.chip);
  });

  it('keeps a single entry when saving the same chip twice and updates savedAt', () => {
    const storage = new MockStorage();
    const pass = createChipDefinition(passthroughSource(), 'Idempotent Lib Chip');
    if (!pass.ok) throw new Error(pass.error);

    saveChip(storage, pass.chip, 100);
    saveChip(storage, pass.chip, 500);

    const summaries = listChips(storage);
    expect(summaries).toHaveLength(1);
    expect(summaries[0]?.savedAt).toBe(500);
  });

  it('saves chip dependencies automatically when saving a composite chip', () => {
    const storage = new MockStorage();
    const childRes = createChipDefinition(passthroughSource(), 'Lib Child Dep');
    if (!childRes.ok) throw new Error(childRes.error);
    const child = childRes.chip;

    // Register child first via saveChip on a separate storage or register directly?
    // Wait: saveChip calls registerChip(parent) which requires child to be registered in engine.
    const tmpStorage = new MockStorage();
    saveChip(tmpStorage, child, 10);

    const parentRes = createChipDefinition(
      {
        components: [
          comp('sw', 'inputSwitch', 0, 0, undefined, 'In'),
          comp('c1', chipTypeOf(child.id), 160, 0, {}),
          comp('led', 'outputLed', 320, 0, undefined, 'Out'),
        ],
        wires: [w('w1', 'sw.out', 'c1.i0'), w('w2', 'c1.o0', 'led.in')],
      },
      'Lib Parent Dep',
    );
    if (!parentRes.ok) throw new Error(parentRes.error);

    expect(saveChip(storage, parentRes.chip, 300)).toEqual({ ok: true, id: parentRes.chip.id });
    const all = loadAllChips(storage);
    expect(all).toEqual([child, parentRes.chip]);
  });

  it('deletes existing chips and returns an error for unknown ids', () => {
    const storage = new MockStorage();
    const pass = createChipDefinition(passthroughSource(), 'Delete Target');
    if (!pass.ok) throw new Error(pass.error);

    saveChip(storage, pass.chip, 100);
    expect(deleteChip(storage, pass.chip.id)).toEqual({ ok: true });
    expect(listChips(storage)).toEqual([]);
    expect(deleteChip(storage, 'missing_id')).toEqual({ ok: false, error: 'Chip not found' });
  });

  it('treats corrupt JSON and wrong shapes as empty and allows later saves', () => {
    const storage = new MockStorage();
    storage.setItem(CHIP_LIBRARY_KEY, '{corrupt json');
    expect(listChips(storage)).toEqual([]);
    expect(loadAllChips(storage)).toEqual([]);

    storage.setItem(CHIP_LIBRARY_KEY, JSON.stringify({ version: 99, entries: [] }));
    expect(listChips(storage)).toEqual([]);

    const pass = createChipDefinition(passthroughSource(), 'After Corrupt');
    if (!pass.ok) throw new Error(pass.error);
    expect(saveChip(storage, pass.chip, 400)).toEqual({ ok: true, id: pass.chip.id });
    expect(listChips(storage)).toHaveLength(1);
  });

  it('skips tampered entries while loading valid ones', () => {
    const storage = new MockStorage();
    const valid = createChipDefinition(passthroughSource(), 'Valid Among Tampered');
    const toTamper = createChipDefinition(halfAdderSource(), 'Original Untampered Entry');
    if (!valid.ok || !toTamper.ok) throw new Error('Setup failed');

    const tampered: ChipDefinition = { ...toTamper.chip, name: 'Tampered Entry' };
    storage.setItem(
      CHIP_LIBRARY_KEY,
      JSON.stringify({
        version: 1,
        entries: {
          [valid.chip.id]: { savedAt: 100, chip: valid.chip },
          [tampered.id]: { savedAt: 200, chip: tampered },
        },
      }),
    );

    const res = registerStoredChips(storage);
    expect(res).toEqual({ registered: 1, skipped: 1 });
    expect(loadAllChips(storage)).toEqual([valid.chip]);
  });

  it('returns storage failure error when setItem throws', () => {
    const storage = new ThrowingStorage();
    const pass = createChipDefinition(passthroughSource(), 'Throwing Save Chip');
    if (!pass.ok) throw new Error(pass.error);

    expect(saveChip(storage, pass.chip, 100)).toEqual({
      ok: false,
      error: 'Could not save: storage is full or unavailable',
    });
  });

  it('enforces the 200-chip library limit', () => {
    const storage = new MockStorage();
    const entries: Record<string, { savedAt: number; chip: ChipDefinition }> = {};
    for (let i = 0; i < 200; i++) {
      const created = createChipDefinition(passthroughSource(), `Cap Chip ${i}`);
      if (!created.ok) throw new Error(created.error);
      entries[created.chip.id] = { savedAt: i, chip: created.chip };
    }
    storage.setItem(CHIP_LIBRARY_KEY, JSON.stringify({ version: 1, entries }));

    const extra = createChipDefinition(passthroughSource(), 'Cap Chip 201');
    if (!extra.ok) throw new Error(extra.error);
    expect(saveChip(storage, extra.chip, 999)).toEqual({
      ok: false,
      error: 'The chip library is full (200 chips). Delete some chips first.',
    });
  });

  it('registerStoredChips registers previously unregistered stored chips', () => {
    const freshWithoutId: Omit<ChipDefinition, 'id'> = {
      name: 'Fresh Never Registered Before',
      inputs: [{ pinId: 'i0', label: 'X', componentId: 'sw_x' }],
      outputs: [{ pinId: 'o0', label: 'Y', componentId: 'led_y' }],
      components: [
        comp('sw_x', 'inputSwitch', 0, 0, undefined, 'X'),
        comp('not_x', 'not', 100, 0),
        comp('led_y', 'outputLed', 200, 0, undefined, 'Y'),
      ],
      wires: [w('w1', 'sw_x.out', 'not_x.in0'), w('w2', 'not_x.out', 'led_y.in')],
    };
    const fresh: ChipDefinition = { id: computeChipId(freshWithoutId), ...freshWithoutId };
    expect(hasComponent(chipTypeOf(fresh.id))).toBe(false);

    const storage = new MockStorage();
    storage.setItem(
      CHIP_LIBRARY_KEY,
      JSON.stringify({
        version: 1,
        entries: { [fresh.id]: { savedAt: 1000, chip: fresh } },
      }),
    );

    expect(registerStoredChips(storage)).toEqual({ registered: 1, skipped: 0 });
    expect(hasComponent(chipTypeOf(fresh.id))).toBe(true);
  });
});
