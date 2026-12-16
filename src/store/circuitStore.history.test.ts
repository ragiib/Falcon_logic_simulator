import { beforeEach, describe, expect, it, vi } from 'vitest';
import { syncIfNeeded } from '@/features/canvas/useSimulationSync';
import { selectInputValue, selectPinValue, useSimStore } from '@/store/simStore';
import { useCircuitStore } from '@/store/circuitStore';
import { useHistoryStore } from '@/store/historyStore';
import { usePersistenceStore } from '@/store/persistenceStore';
import { useTimingStore } from '@/store/timingStore';
import { useTruthTableStore } from '@/store/truthTableStore';
import { useUiStore } from '@/store/uiStore';
import type { StorageLike } from '@/store/circuitLibrary';

function createFakeStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => {
      map.set(k, v);
    },
    removeItem: (k) => {
      map.delete(k);
    },
  };
}

describe('circuitStore undo/redo integration', () => {
  beforeEach(() => {
    useCircuitStore.getState().resetCircuit();
    useHistoryStore.getState().clear();
    useUiStore.setState({
      selectedIds: [],
      selectedWireIds: [],
      clipboard: null,
    });
    useSimStore.setState({
      compiled: null,
      simState: null,
      mode: 'instant',
      running: false,
      speedMs: 500,
      clockRunning: false,
      clockHalfPeriodMs: 500,
      status: 'idle',
      settleTicks: 0,
      period: null,
      lastSyncedKey: null,
    });
    usePersistenceStore.setState({
      currentLibraryId: null,
      savedSnapshot: null,
    });
    useTruthTableStore.getState().clear();
    useTimingStore.getState().reset();
  });

  it('addComponent undo removes it and redo restores it with the same id', () => {
    const id = useCircuitStore.getState().addComponent('and', { x: 16, y: 32 })!;
    expect(useCircuitStore.getState().circuit.components).toHaveLength(1);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0);

    useHistoryStore.getState().redo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(1);
    expect(useCircuitStore.getState().circuit.components[0]?.id).toBe(id);
  });

  it('addWire success is undoable while rejected addWire records nothing', () => {
    const sw = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 0 })!;
    const led = useCircuitStore.getState().addComponent('outputLed', { x: 100, y: 0 })!;
    const historyCountBefore = useHistoryStore.getState().past.length;

    const bad = useCircuitStore
      .getState()
      .addWire({ componentId: sw, pinId: 'badPin' }, { componentId: led, pinId: 'in' });
    expect(bad.ok).toBe(false);
    expect(useHistoryStore.getState().past).toHaveLength(historyCountBefore);

    const good = useCircuitStore
      .getState()
      .addWire({ componentId: sw, pinId: 'out' }, { componentId: led, pinId: 'in' });
    expect(good.ok).toBe(true);
    expect(useHistoryStore.getState().past).toHaveLength(historyCountBefore + 1);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(0);
    useHistoryStore.getState().redo();
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(1);
  });

  it('removeComponents undo restores components and wires', () => {
    const sw = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 0 })!;
    const led = useCircuitStore.getState().addComponent('outputLed', { x: 100, y: 0 })!;
    useCircuitStore
      .getState()
      .addWire({ componentId: sw, pinId: 'out' }, { componentId: led, pinId: 'in' });

    useCircuitStore.getState().removeComponents([sw]);
    expect(useCircuitStore.getState().circuit.components).toHaveLength(1);
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(0);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(2);
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(1);
  });

  it('setComponentParam resizing a gate restores removed wires in one undo step', () => {
    const sw1 = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 0 })!;
    const sw2 = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 40 })!;
    const sw3 = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 80 })!;
    const andId = useCircuitStore.getState().addComponent('and', { x: 120, y: 0 })!;

    useCircuitStore.getState().setComponentParam(andId, 'inputs', 3);
    useCircuitStore
      .getState()
      .addWire({ componentId: sw1, pinId: 'out' }, { componentId: andId, pinId: 'in0' });
    useCircuitStore
      .getState()
      .addWire({ componentId: sw2, pinId: 'out' }, { componentId: andId, pinId: 'in1' });
    useCircuitStore
      .getState()
      .addWire({ componentId: sw3, pinId: 'out' }, { componentId: andId, pinId: 'in2' });
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(3);

    useCircuitStore.getState().setComponentParam(andId, 'inputs', 2);
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(2);

    useHistoryStore.getState().undo();
    const restoredGate = useCircuitStore.getState().circuit.components.find((c) => c.id === andId);
    expect(restoredGate?.params['inputs']).toBe(3);
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(3);
  });

  it('toggleInputSwitch undo flips back, while toggleAllClocks records nothing and toggleClock records', () => {
    const sw = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 0 })!;
    const clk = useCircuitStore.getState().addComponent('clock', { x: 0, y: 80 })!;

    useCircuitStore.getState().toggleInputSwitch(sw);
    expect(
      useCircuitStore.getState().circuit.components.find((c) => c.id === sw)?.params['value'],
    ).toBe(true);
    useHistoryStore.getState().undo();
    expect(
      useCircuitStore.getState().circuit.components.find((c) => c.id === sw)?.params['value'],
    ).toBe(false);

    const beforeAuto = useHistoryStore.getState().past.length;
    for (let i = 0; i < 5; i++) {
      useCircuitStore.getState().toggleAllClocks();
    }
    expect(useHistoryStore.getState().past).toHaveLength(beforeAuto);

    useCircuitStore.getState().toggleClock(clk);
    expect(useHistoryStore.getState().past).toHaveLength(beforeAuto + 1);
    expect(
      useCircuitStore.getState().circuit.components.find((c) => c.id === clk)?.params['value'],
    ).toBe(false);

    useHistoryStore.getState().undo();
    expect(
      useCircuitStore.getState().circuit.components.find((c) => c.id === clk)?.params['value'],
    ).toBe(true);
  });

  it('handles setPositions, beginMove drag batching, and cancelMoveIfUnchanged', () => {
    const c1 = useCircuitStore.getState().addComponent('and', { x: 16, y: 32 })!;
    const countAfterAdd = useHistoryStore.getState().past.length;

    // setPositions alone records nothing
    useCircuitStore.getState().setPositions({ [c1]: { x: 32, y: 48 } });
    expect(useHistoryStore.getState().past).toHaveLength(countAfterAdd);

    // beginMove + several setPositions -> 1 undo restores original positions
    useCircuitStore.getState().beginMove();
    useCircuitStore.getState().setPositions({ [c1]: { x: 64, y: 64 } });
    useCircuitStore.getState().setPositions({ [c1]: { x: 96, y: 80 } });
    useCircuitStore.getState().setPositions({ [c1]: { x: 128, y: 112 } });
    useCircuitStore.getState().cancelMoveIfUnchanged();
    expect(useHistoryStore.getState().past).toHaveLength(countAfterAdd + 1);

    useHistoryStore.getState().undo();
    expect(
      useCircuitStore.getState().circuit.components.find((c) => c.id === c1)?.position,
    ).toEqual({ x: 32, y: 48 });

    // beginMove + cancelMoveIfUnchanged with no real movement leaves history unchanged
    const beforeNoOpMove = useHistoryStore.getState().past.length;
    useCircuitStore.getState().beginMove();
    expect(useHistoryStore.getState().past).toHaveLength(beforeNoOpMove + 1);
    useCircuitStore.getState().cancelMoveIfUnchanged();
    expect(useHistoryStore.getState().past).toHaveLength(beforeNoOpMove);
  });

  it('insertTemplate and duplicateComponents undo in one step', () => {
    const tplIds = useCircuitStore.getState().insertTemplate('halfAdder', { x: 0, y: 0 });
    expect(tplIds).toHaveLength(6);
    expect(useCircuitStore.getState().circuit.components).toHaveLength(6);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0);
    expect(useCircuitStore.getState().circuit.wires).toHaveLength(0);

    useHistoryStore.getState().redo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(6);

    const dupIds = useCircuitStore.getState().duplicateComponents(tplIds);
    expect(dupIds).toHaveLength(6);
    expect(useCircuitStore.getState().circuit.components).toHaveLength(12);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(6);
  });

  it('coalesces 5 setComponentLabel calls within 800 ms into one undo step', () => {
    const sw = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 0 })!;
    const nowSpy = vi.spyOn(Date, 'now');
    let t = 10000;
    nowSpy.mockImplementation(() => t);

    try {
      const labels = ['A', 'AB', 'ABC', 'ABCD', 'ABCDE'];
      for (const label of labels) {
        useCircuitStore.getState().setComponentLabel(sw, label);
        t += 100;
      }

      expect(useCircuitStore.getState().circuit.components.find((c) => c.id === sw)?.label).toBe(
        'ABCDE',
      );

      // One undo returns directly to undefined (original label)
      useHistoryStore.getState().undo();
      expect(
        useCircuitStore.getState().circuit.components.find((c) => c.id === sw)?.label,
      ).toBeUndefined();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('replaceCircuit clears history and setCircuitName is undoable', () => {
    useCircuitStore.getState().setCircuitName('Custom Name');
    expect(useCircuitStore.getState().circuit.name).toBe('Custom Name');
    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.name).toBe('Untitled circuit');

    useCircuitStore.getState().setCircuitName('Before Replace');
    expect(useHistoryStore.getState().past.length).toBeGreaterThan(0);

    useCircuitStore.getState().replaceCircuit({
      version: 1,
      name: 'Replaced',
      components: [],
      wires: [],
    });
    expect(useHistoryStore.getState().past).toEqual([]);
    expect(useHistoryStore.getState().future).toEqual([]);
  });

  it('prunes selectedIds after undo removes a selected component', () => {
    const id = useCircuitStore.getState().addComponent('and', { x: 0, y: 0 })!;
    useUiStore.getState().setSelectedIds([id]);

    useHistoryStore.getState().undo();
    expect(useCircuitStore.getState().circuit.components).toHaveLength(0);
    expect(useUiStore.getState().selectedIds).toEqual([]);
  });

  it('syncIfNeeded updates LED after undo and persistence isDirty reverts to false on undo', () => {
    const storage = createFakeStorage();
    const sw = useCircuitStore.getState().addComponent('inputSwitch', { x: 0, y: 0 })!;
    const led = useCircuitStore.getState().addComponent('outputLed', { x: 100, y: 0 })!;
    useCircuitStore
      .getState()
      .addWire({ componentId: sw, pinId: 'out' }, { componentId: led, pinId: 'in' });

    const saveRes = usePersistenceStore.getState().saveCurrent(storage);
    expect(saveRes.ok).toBe(true);
    expect(usePersistenceStore.getState().isDirty()).toBe(false);

    useCircuitStore.getState().toggleInputSwitch(sw);
    syncIfNeeded(useCircuitStore.getState().circuit);
    expect(selectInputValue(led, 'in')(useSimStore.getState())).toBe(1);
    expect(usePersistenceStore.getState().isDirty()).toBe(true);

    useHistoryStore.getState().undo();
    syncIfNeeded(useCircuitStore.getState().circuit);
    expect(selectInputValue(led, 'in')(useSimStore.getState())).toBe(0);
    expect(usePersistenceStore.getState().isDirty()).toBe(false);
  });

  it('preserves SR latch memory in simState across undo of an unrelated edit', () => {
    const cs = useCircuitStore.getState();
    const swS = cs.addComponent('inputSwitch', { x: 0, y: 0 })!;
    const swR = cs.addComponent('inputSwitch', { x: 0, y: 100 })!;
    const norQ = cs.addComponent('nor', { x: 160, y: 0 })!;
    const norQb = cs.addComponent('nor', { x: 160, y: 100 })!;
    cs.addWire({ componentId: swR, pinId: 'out' }, { componentId: norQ, pinId: 'in0' });
    cs.addWire({ componentId: norQb, pinId: 'out' }, { componentId: norQ, pinId: 'in1' });
    cs.addWire({ componentId: swS, pinId: 'out' }, { componentId: norQb, pinId: 'in0' });
    cs.addWire({ componentId: norQ, pinId: 'out' }, { componentId: norQb, pinId: 'in1' });

    // Set S=1, R=0 -> Q=1
    useCircuitStore.getState().toggleInputSwitch(swS);
    syncIfNeeded(useCircuitStore.getState().circuit);
    expect(selectPinValue(norQ, 'out')(useSimStore.getState())).toBe(1);

    // Hold S=0, R=0 -> Q stays 1
    useCircuitStore.getState().toggleInputSwitch(swS);
    syncIfNeeded(useCircuitStore.getState().circuit);
    expect(selectPinValue(norQ, 'out')(useSimStore.getState())).toBe(1);

    // Unrelated edit: add an extra gate, then undo it -> latch Q remains 1
    useCircuitStore.getState().addComponent('and', { x: 400, y: 400 });
    syncIfNeeded(useCircuitStore.getState().circuit);
    useHistoryStore.getState().undo();
    syncIfNeeded(useCircuitStore.getState().circuit);
    expect(selectPinValue(norQ, 'out')(useSimStore.getState())).toBe(1);
  });

  describe('removeSelection', () => {
    it('removes component and connected wires in one history entry and restores all in one undo', () => {
      const cs = useCircuitStore.getState();
      const sw = cs.addComponent('inputSwitch', { x: 0, y: 0 })!;
      const andId = cs.addComponent('and', { x: 120, y: 0 })!;
      const led = cs.addComponent('outputLed', { x: 240, y: 0 })!;
      const w1 = cs.addWire(
        { componentId: sw, pinId: 'out' },
        { componentId: andId, pinId: 'in0' },
      );
      const w2 = cs.addWire(
        { componentId: andId, pinId: 'out' },
        { componentId: led, pinId: 'in' },
      );
      const w1Id = (w1 as { ok: true; wireId: string }).wireId;
      const w2Id = (w2 as { ok: true; wireId: string }).wireId;

      useUiStore.getState().setSelectedIds([sw, andId]);
      useUiStore.getState().setSelectedWireIds([w1Id, w2Id]);

      const pastBefore = useHistoryStore.getState().past.length;
      useCircuitStore.getState().removeSelection([andId], [w1Id, w2Id]);

      expect(useHistoryStore.getState().past).toHaveLength(pastBefore + 1);
      expect(useCircuitStore.getState().circuit.components).toHaveLength(2);
      expect(useCircuitStore.getState().circuit.wires).toHaveLength(0);
      expect(useUiStore.getState().selectedIds).toEqual([sw]);
      expect(useUiStore.getState().selectedWireIds).toEqual([]);

      useHistoryStore.getState().undo();
      expect(useCircuitStore.getState().circuit.components).toHaveLength(3);
      expect(useCircuitStore.getState().circuit.wires).toHaveLength(2);
    });

    it('removes only specified wires in one step and leaves circuit/history unchanged on empty or unknown ids', () => {
      const cs = useCircuitStore.getState();
      const sw = cs.addComponent('inputSwitch', { x: 0, y: 0 })!;
      const led = cs.addComponent('outputLed', { x: 120, y: 0 })!;
      const w = cs.addWire({ componentId: sw, pinId: 'out' }, { componentId: led, pinId: 'in' });
      const wId = (w as { ok: true; wireId: string }).wireId;

      const pastBefore = useHistoryStore.getState().past.length;
      useCircuitStore.getState().removeSelection([], []);
      useCircuitStore.getState().removeSelection(['unknown_comp'], ['unknown_wire']);
      expect(useHistoryStore.getState().past).toHaveLength(pastBefore);
      expect(useCircuitStore.getState().circuit.wires).toHaveLength(1);

      useCircuitStore.getState().removeSelection([], [wId]);
      expect(useHistoryStore.getState().past).toHaveLength(pastBefore + 1);
      expect(useCircuitStore.getState().circuit.wires).toHaveLength(0);

      useHistoryStore.getState().undo();
      expect(useCircuitStore.getState().circuit.wires).toHaveLength(1);
    });
  });
});
