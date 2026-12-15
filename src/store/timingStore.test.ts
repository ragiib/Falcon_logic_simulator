import { beforeEach, describe, expect, it } from 'vitest';
import type { Circuit } from '@/model';
import { compileCircuit, createInitialState, settle } from '@/engine';
import { useCircuitStore } from '@/store/circuitStore';
import { useTimingStore } from './timingStore';

describe('timingStore', () => {
  beforeEach(() => {
    useTimingStore.getState().reset();
    useTimingStore.getState().setRecording(true);
    useCircuitStore.getState().resetCircuit();
  });

  const makeCircuit = (): Circuit => ({
    version: 1,
    name: 'Test Circuit',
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
  });

  it('records channels and one sample for switch + LED circuit', () => {
    const circuit = makeCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state);
    const s = useTimingStore.getState();

    expect(s.channels).toHaveLength(2);
    expect(s.channels.map((c) => c.componentId)).toEqual(['sw1', 'led1']);
    expect(s.samples).toHaveLength(1);
    expect(s.samples[0]?.values).toEqual([1, 1]);
  });

  it('appends samples when recorded twice with identical channels', () => {
    const circuit = makeCircuit();
    const compiled = compileCircuit(circuit);
    const state1 = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state1);
    expect(useTimingStore.getState().samples).toHaveLength(1);

    useTimingStore.getState().record(circuit, compiled, state1);
    expect(useTimingStore.getState().samples).toHaveLength(2);
  });

  it('clears old samples before adding new one when channel set changes', () => {
    const c1 = makeCircuit();
    const comp1 = compileCircuit(c1);
    const s1 = settle(comp1, createInitialState(comp1)).state;

    useTimingStore.getState().record(c1, comp1, s1);
    useTimingStore.getState().record(c1, comp1, s1);
    expect(useTimingStore.getState().samples).toHaveLength(2);

    // Add a switch -> channel set changes
    const c2: Circuit = {
      ...c1,
      components: [
        ...c1.components,
        { id: 'sw2', type: 'inputSwitch', position: { x: 0, y: 50 }, params: { value: false } },
      ],
    };
    const comp2 = compileCircuit(c2);
    const s2 = settle(comp2, createInitialState(comp2)).state;

    useTimingStore.getState().record(c2, comp2, s2);
    const stateAfter = useTimingStore.getState();
    expect(stateAfter.channels).toHaveLength(3);
    expect(stateAfter.samples).toHaveLength(1); // Cleared old 2, appended new 1
    expect(stateAfter.samples[0]?.values).toHaveLength(3);
  });

  it('does nothing when recording is false', () => {
    useTimingStore.getState().setRecording(false);

    const circuit = makeCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state);
    expect(useTimingStore.getState().samples).toHaveLength(0);
    expect(useTimingStore.getState().channels).toHaveLength(0);
  });

  it('clear keeps channels and empties samples', () => {
    const circuit = makeCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state);
    expect(useTimingStore.getState().samples).toHaveLength(1);

    useTimingStore.getState().clear();
    expect(useTimingStore.getState().samples).toHaveLength(0);
    expect(useTimingStore.getState().channels).toHaveLength(2);
  });

  it('reset empties channels, key and samples without changing recording flag', () => {
    const circuit = makeCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state);
    useTimingStore.getState().setRecording(false);

    useTimingStore.getState().reset();
    const s = useTimingStore.getState();
    expect(s.channels).toEqual([]);
    expect(s.channelsKey).toBe('');
    expect(s.samples).toEqual([]);
    expect(s.recording).toBe(false); // preserved
  });

  it('records nothing for a circuit with no input/clock/output channels', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Gates only',
      components: [{ id: 'and1', type: 'and', position: { x: 0, y: 0 }, params: {} }],
      wires: [],
    };
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state);
    expect(useTimingStore.getState().channels).toEqual([]);
    expect(useTimingStore.getState().samples).toEqual([]);
  });

  it('resets timing store when replaceCircuit is called in circuitStore', () => {
    const circuit = makeCircuit();
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;

    useTimingStore.getState().record(circuit, compiled, state);
    expect(useTimingStore.getState().samples).toHaveLength(1);

    useCircuitStore.getState().replaceCircuit(circuit);
    expect(useTimingStore.getState().samples).toHaveLength(0);
    expect(useTimingStore.getState().channels).toHaveLength(0);
  });
});
