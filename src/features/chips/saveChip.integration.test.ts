import { beforeEach, describe, expect, it } from 'vitest';
import { chipTypeOf, createChipDefinition } from '@/engine';
import { halfAdderSource } from '@/engine/chips/chipTestUtils';
import { CURRENT_SCHEMA_VERSION, type Circuit } from '@/model';
import {
  type StorageLike,
  selectInputValue,
  useChipStore,
  useCircuitStore,
  usePersistenceStore,
  useSimStore,
} from '@/store';
import { syncIfNeeded } from '@/features/canvas/useSimulationSync';
import { buildChipSource } from './chipDraft';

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

describe('SaveChip end-to-end store integration', () => {
  beforeEach(() => {
    useChipStore.setState({ chips: [], version: 0 });
    usePersistenceStore.setState({ currentLibraryId: null, savedSnapshot: null });
    useSimStore.setState({
      mode: 'instant',
      running: false,
      clockRunning: false,
      lastSyncedKey: null,
    });
    useCircuitStore.getState().replaceCircuit({
      version: CURRENT_SCHEMA_VERSION,
      name: 'Untitled circuit',
      components: [],
      wires: [],
    });
  });

  it('creates, saves, instantiates, simulates, persists, and deletes a half-adder chip', () => {
    const storage = new MockStorage();
    const haSrc = halfAdderSource();
    const sourceCircuit: Circuit = {
      version: CURRENT_SCHEMA_VERSION,
      name: 'UI Half Adder',
      components: [...haSrc.components],
      wires: [...haSrc.wires],
    };

    const created = createChipDefinition(buildChipSource(sourceCircuit), 'UI Half Adder');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const chip = created.chip;

    expect(useChipStore.getState().addChip(storage, chip)).toEqual({ ok: true });
    expect(useChipStore.getState().chips.some((c) => c.id === chip.id)).toBe(true);

    // Start a fresh empty circuit and drop the chip instance + I/O
    useCircuitStore.getState().replaceCircuit({
      version: CURRENT_SCHEMA_VERSION,
      name: 'Using Chip',
      components: [],
      wires: [],
    });

    const chipInstanceId = useCircuitStore
      .getState()
      .addComponent(chipTypeOf(chip.id), { x: 160, y: 96 })!;
    expect(chipInstanceId).toBeTruthy();

    const instanceComp = useCircuitStore
      .getState()
      .circuit.components.find((c) => c.id === chipInstanceId);
    expect(instanceComp?.params).toEqual({});

    const swA = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 64 })!;
    const swB = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 128 })!;
    const ledSum = useCircuitStore.getState().addComponent('outputLed', { x: 320, y: 64 })!;
    const ledCarry = useCircuitStore.getState().addComponent('outputLed', { x: 320, y: 128 })!;

    expect(
      useCircuitStore
        .getState()
        .addWire({ componentId: swA, pinId: 'out' }, { componentId: chipInstanceId, pinId: 'i0' })
        .ok,
    ).toBe(true);
    expect(
      useCircuitStore
        .getState()
        .addWire({ componentId: swB, pinId: 'out' }, { componentId: chipInstanceId, pinId: 'i1' })
        .ok,
    ).toBe(true);
    expect(
      useCircuitStore
        .getState()
        .addWire({ componentId: chipInstanceId, pinId: 'o0' }, { componentId: ledSum, pinId: 'in' })
        .ok,
    ).toBe(true);
    expect(
      useCircuitStore
        .getState()
        .addWire(
          { componentId: chipInstanceId, pinId: 'o1' },
          { componentId: ledCarry, pinId: 'in' },
        ).ok,
    ).toBe(true);

    const setSwitch = (id: string, val: boolean) => {
      useCircuitStore.getState().setComponentParam(id, 'value', val);
    };

    const combinations: [boolean, boolean, 0 | 1, 0 | 1][] = [
      [false, false, 0, 0],
      [false, true, 1, 0],
      [true, false, 1, 0],
      [true, true, 0, 1],
    ];

    for (const [aVal, bVal, expectedSum, expectedCarry] of combinations) {
      setSwitch(swA, aVal);
      setSwitch(swB, bVal);
      syncIfNeeded(useCircuitStore.getState().circuit);
      const sim = useSimStore.getState();
      expect(selectInputValue(ledSum, 'in')(sim)).toBe(expectedSum);
      expect(selectInputValue(ledCarry, 'in')(sim)).toBe(expectedCarry);
    }

    // Save circuit to library, reset, and reopen
    const saveRes = usePersistenceStore.getState().saveCurrent(storage);
    expect(saveRes.ok).toBe(true);
    if (!saveRes.ok) return;

    usePersistenceStore.getState().startNew();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0);

    const openRes = usePersistenceStore.getState().openFromLibrary(storage, saveRes.id);
    expect(openRes).toEqual({ ok: true, warnings: [] });
    const reopened = useCircuitStore.getState().circuit;
    expect(reopened.components.some((c) => c.id === chipInstanceId)).toBe(true);
    expect(reopened.chips).toEqual([chip]);

    syncIfNeeded(reopened);
    expect(selectInputValue(ledSum, 'in')(useSimStore.getState())).toBe(0);
    expect(selectInputValue(ledCarry, 'in')(useSimStore.getState())).toBe(1);

    // Deleting chip from library keeps the already-loaded circuit working
    expect(useChipStore.getState().removeChip(storage, chip.id)).toEqual({ ok: true });
    expect(useChipStore.getState().chips).toEqual([]);

    setSwitch(swA, true);
    setSwitch(swB, false);
    syncIfNeeded(useCircuitStore.getState().circuit);
    expect(selectInputValue(ledSum, 'in')(useSimStore.getState())).toBe(1);
    expect(selectInputValue(ledCarry, 'in')(useSimStore.getState())).toBe(0);

    // init(storage) is idempotent
    useChipStore.getState().init(storage);
    useChipStore.getState().init(storage);
    expect(useChipStore.getState().chips).toEqual([]);
  });
});
