import { beforeEach, describe, expect, it } from 'vitest';
import type { Circuit } from '@/model';
import { compileCircuit, createInitialState, settle, tick } from '@/engine';
import { useCircuitStore } from '@/store/circuitStore';
import { circuitSimKey, useSimStore } from '@/store/simStore';
import { useTimingStore } from '@/store/timingStore';
import { recordIfChanged } from '@/features/timing/useTimingRecorder';

describe('timingRecorder', () => {
  beforeEach(() => {
    useTimingStore.getState().reset();
    useTimingStore.getState().setRecording(true);
    useCircuitStore.getState().resetCircuit();
    useSimStore.setState({
      compiled: null,
      simState: null,
      lastSyncedKey: null,
    });
  });

  const setupCircuit = (): Circuit => {
    const circuit: Circuit = {
      version: 1,
      name: 'Recorder Test',
      components: [
        { id: 'sw1', type: 'inputSwitch', position: { x: 0, y: 0 }, params: { value: true } },
        { id: 'led1', type: 'outputLed', position: { x: 100, y: 0 }, params: {} },
      ],
      wires: [
        {
          id: 'w1',
          from: { componentId: 'sw1', pinId: 'out' },
          to: { componentId: 'led1', pinId: 'in' },
        },
      ],
    };
    useCircuitStore.getState().replaceCircuit(circuit);
    return circuit;
  };

  it('records when the sim state object changed', () => {
    const circuit = setupCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;
    const key = circuitSimKey(circuit);

    useSimStore.setState({ compiled, simState: state, lastSyncedKey: key });

    const prev = null;
    const next = recordIfChanged(prev);
    expect(next).toBe(state);
    expect(useTimingStore.getState().samples).toHaveLength(1);
  });

  it('does not record when sim state is the exact same object', () => {
    const circuit = setupCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;
    const key = circuitSimKey(circuit);

    useSimStore.setState({ compiled, simState: state, lastSyncedKey: key });

    const prev = state;
    const next = recordIfChanged(prev);
    expect(next).toBe(state);
    expect(useTimingStore.getState().samples).toHaveLength(0);
  });

  it('clears history when tick decreases with the same lastSyncedKey', () => {
    const circuit = setupCircuit();
    const compiled = compileCircuit(circuit);
    const baseState = createInitialState(compiled);
    const state1 = tick(compiled, baseState); // tick 1
    const state2 = tick(compiled, state1); // tick 2
    const key = circuitSimKey(circuit);

    // Initial state at tick 2
    useSimStore.setState({ compiled, simState: state2, lastSyncedKey: key });
    let current = recordIfChanged(null);
    expect(useTimingStore.getState().samples).toHaveLength(1);

    // Add another sample
    const state3 = tick(compiled, state2); // tick 3
    useSimStore.setState({ compiled, simState: state3, lastSyncedKey: key });
    current = recordIfChanged(current);
    expect(useTimingStore.getState().samples).toHaveLength(2);

    // Reset simulation: tick drops back to 0 with the SAME lastSyncedKey
    const resetState = createInitialState(compiled); // tick 0
    useSimStore.setState({ compiled, simState: resetState, lastSyncedKey: key });

    current = recordIfChanged(current, key);
    // History should have cleared and then recorded the reset state
    expect(useTimingStore.getState().samples).toHaveLength(1);
    expect(current).toBe(resetState);
  });

  it('does nothing when compiled or simState is null', () => {
    useSimStore.setState({ compiled: null, simState: null, lastSyncedKey: null });
    const next = recordIfChanged(null);
    expect(next).toBeNull();
    expect(useTimingStore.getState().samples).toHaveLength(0);

    const circuit = setupCircuit();
    const compiled = compileCircuit(circuit);
    useSimStore.setState({ compiled, simState: null });
    const next2 = recordIfChanged(null);
    expect(next2).toBeNull();
    expect(useTimingStore.getState().samples).toHaveLength(0);
  });
});
