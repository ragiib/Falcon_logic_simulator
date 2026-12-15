import { beforeEach, describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, type Circuit } from '@/model';
import { useCircuitStore } from '@/store/circuitStore';
import { MAX_HISTORY, selectCanRedo, selectCanUndo, useHistoryStore } from '@/store/historyStore';
import { useUiStore } from '@/store/uiStore';

function makeCircuit(name: string): Circuit {
  return {
    version: CURRENT_SCHEMA_VERSION,
    name,
    components: [],
    wires: [],
  };
}

describe('historyStore', () => {
  beforeEach(() => {
    useHistoryStore.getState().clear();
    useCircuitStore.getState().resetCircuit();
    useUiStore.setState({ selectedIds: [], selectedWireIds: [] });
  });

  it('record pushes onto past, clears future, skips identical reference, caps at MAX_HISTORY, and clear empties both', () => {
    const c1 = makeCircuit('c1');
    const c2 = makeCircuit('c2');

    useHistoryStore.getState().record(c1);
    expect(useHistoryStore.getState().past).toEqual([c1]);
    expect(selectCanUndo(useHistoryStore.getState())).toBe(true);
    expect(selectCanRedo(useHistoryStore.getState())).toBe(false);

    // Same reference twice adds only one entry
    useHistoryStore.getState().record(c1);
    expect(useHistoryStore.getState().past).toHaveLength(1);

    // Push c2 and test undo + new record clearing future
    useHistoryStore.getState().record(c2);
    useHistoryStore.getState().undo();
    expect(selectCanRedo(useHistoryStore.getState())).toBe(true);
    expect(useHistoryStore.getState().future).toHaveLength(1);

    const c3 = makeCircuit('c3');
    useHistoryStore.getState().record(c3);
    expect(useHistoryStore.getState().future).toEqual([]);
    expect(selectCanRedo(useHistoryStore.getState())).toBe(false);

    // Cap at MAX_HISTORY (105 distinct records -> 100 kept, oldest dropped)
    useHistoryStore.getState().clear();
    expect(useHistoryStore.getState().past).toEqual([]);
    expect(useHistoryStore.getState().future).toEqual([]);

    const circuits: Circuit[] = [];
    for (let i = 0; i < 105; i++) {
      const c = makeCircuit(`item_${i}`);
      circuits.push(c);
      useHistoryStore.getState().record(c);
    }

    const past = useHistoryStore.getState().past;
    expect(past).toHaveLength(MAX_HISTORY);
    expect(past[0]).toBe(circuits[5]);
    expect(past[MAX_HISTORY - 1]).toBe(circuits[104]);

    useHistoryStore.getState().clear();
    expect(useHistoryStore.getState().past).toEqual([]);
    expect(useHistoryStore.getState().future).toEqual([]);
  });

  it('handles coalescing rules with explicit now timestamps', () => {
    const c1 = makeCircuit('c1');
    const c2 = makeCircuit('c2');
    const c3 = makeCircuit('c3');
    const c4 = makeCircuit('c4');
    const c5 = makeCircuit('c5');
    const c6 = makeCircuit('c6');

    // Same key within 800 ms -> adds one entry
    useHistoryStore.getState().record(c1, 'label:x', 1000);
    useHistoryStore.getState().record(c2, 'label:x', 1500);
    expect(useHistoryStore.getState().past).toEqual([c1]);

    // Same key after 800 ms -> adds another entry
    useHistoryStore.getState().record(c3, 'label:x', 1801);
    expect(useHistoryStore.getState().past).toEqual([c1, c3]);

    // Different key within 800 ms -> adds separate entry
    useHistoryStore.getState().record(c4, 'label:y', 1900);
    expect(useHistoryStore.getState().past).toEqual([c1, c3, c4]);

    // Record with no key never coalesces
    useHistoryStore.getState().record(c5, undefined, 1910);
    useHistoryStore.getState().record(c6, undefined, 1920);
    expect(useHistoryStore.getState().past).toEqual([c1, c3, c4, c5, c6]);
  });

  it('undo on empty history does nothing and undo/redo restore exact circuit references', () => {
    const initial = useCircuitStore.getState().circuit;
    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit).toBe(initial);

    const step1 = makeCircuit('step1');
    const step2 = makeCircuit('step2');

    useHistoryStore.getState().record(initial);
    useCircuitStore.getState().setCircuitSilently(step1);

    useHistoryStore.getState().record(step1);
    useCircuitStore.getState().setCircuitSilently(step2);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit).toBe(step1);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit).toBe(initial);

    useHistoryStore.getState().redo();
    expect(useCircuitStore.getState().circuit).toBe(step1);

    useHistoryStore.getState().redo();
    expect(useCircuitStore.getState().circuit).toBe(step2);

    // A new action after an undo clears future
    useHistoryStore.getState().undo();
    expect(useHistoryStore.getState().future).toHaveLength(1);
    const branch = makeCircuit('branch');
    useHistoryStore.getState().record(step1);
    useCircuitStore.getState().setCircuitSilently(branch);
    expect(useHistoryStore.getState().future).toEqual([]);
  });
});
