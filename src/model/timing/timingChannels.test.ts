import { describe, expect, it } from 'vitest';
import type { Circuit } from '@/model/types';
import { channelsKey, deriveChannels } from './timingChannels';

describe('deriveChannels', () => {
  it('places inputs and clocks before outputs', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Test',
      components: [
        { id: 'led1', type: 'outputLed', position: { x: 0, y: 0 }, params: {} },
        { id: 'sw1', type: 'inputSwitch', position: { x: 100, y: 100 }, params: {} },
        { id: 'clk1', type: 'clock', position: { x: 50, y: 50 }, params: {} },
      ],
      wires: [],
    };

    const channels = deriveChannels(circuit);
    expect(channels.map((c) => c.componentId)).toEqual(['clk1', 'sw1', 'led1']);
    expect(channels.map((c) => c.kind)).toEqual(['clock', 'input', 'output']);
  });

  it('sorts within group by y asc, then x asc, then circuit order', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Sort Test',
      components: [
        { id: 'sw3', type: 'inputSwitch', position: { x: 50, y: 100 }, params: {} },
        { id: 'sw2', type: 'inputSwitch', position: { x: 100, y: 50 }, params: {} },
        { id: 'sw1', type: 'inputSwitch', position: { x: 20, y: 50 }, params: {} },
        { id: 'sw4', type: 'inputSwitch', position: { x: 50, y: 100 }, params: {} },
      ],
      wires: [],
    };

    const channels = deriveChannels(circuit);
    expect(channels.map((c) => c.componentId)).toEqual(['sw1', 'sw2', 'sw3', 'sw4']);
  });

  it('assigns default names IN1, IN2, CLK1, OUT1, OUT2 numbered within kind', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Default Names',
      components: [
        { id: 'sw1', type: 'inputSwitch', position: { x: 0, y: 0 }, params: {} },
        { id: 'clk1', type: 'clock', position: { x: 0, y: 50 }, params: {} },
        { id: 'sw2', type: 'inputSwitch', position: { x: 0, y: 100 }, params: {} },
        { id: 'led1', type: 'outputLed', position: { x: 100, y: 0 }, params: {} },
        { id: 'led2', type: 'outputLed', position: { x: 100, y: 50 }, params: {} },
      ],
      wires: [],
    };

    const channels = deriveChannels(circuit);
    expect(channels.map((c) => c.name)).toEqual(['IN1', 'CLK1', 'IN2', 'OUT1', 'OUT2']);
  });

  it('uses labels when present and falls back for whitespace-only label', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Labels',
      components: [
        {
          id: 'sw1',
          type: 'inputSwitch',
          label: '  Enable  ',
          position: { x: 0, y: 0 },
          params: {},
        },
        { id: 'sw2', type: 'inputSwitch', label: '   ', position: { x: 0, y: 50 }, params: {} },
        { id: 'led1', type: 'outputLed', label: 'Q', position: { x: 100, y: 0 }, params: {} },
      ],
      wires: [],
    };

    const channels = deriveChannels(circuit);
    expect(channels.map((c) => c.name)).toEqual(['Enable', 'IN2', 'Q']);
  });

  it('resolves duplicate names with (2), (3) suffixes and guards against collisions with existing names', () => {
    // 1. Simple duplicates: A, A -> A, A (2)
    const c1: Circuit = {
      version: 1,
      name: 'Duplicates',
      components: [
        { id: 'sw1', type: 'inputSwitch', label: 'A', position: { x: 0, y: 0 }, params: {} },
        { id: 'sw2', type: 'inputSwitch', label: 'A', position: { x: 0, y: 50 }, params: {} },
      ],
      wires: [],
    };
    expect(deriveChannels(c1).map((c) => c.name)).toEqual(['A', 'A (2)']);

    // 2. Collision guard: sw1 is A, sw2 has label A (2), sw3 is duplicate A -> sw3 becomes A (3)
    const c2: Circuit = {
      version: 1,
      name: 'Collision',
      components: [
        { id: 'sw1', type: 'inputSwitch', label: 'A', position: { x: 0, y: 0 }, params: {} },
        { id: 'sw2', type: 'inputSwitch', label: 'A (2)', position: { x: 0, y: 50 }, params: {} },
        { id: 'sw3', type: 'inputSwitch', label: 'A', position: { x: 0, y: 100 }, params: {} },
      ],
      wires: [],
    };
    expect(deriveChannels(c2).map((c) => c.name)).toEqual(['A', 'A (2)', 'A (3)']);
  });

  it('ignores components of other types (gates, etc.)', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Other Types',
      components: [
        { id: 'g1', type: 'and', position: { x: 0, y: 0 }, params: { inputs: 2 } },
        { id: 'sw1', type: 'inputSwitch', position: { x: 0, y: 50 }, params: {} },
        { id: 'reg1', type: 'register', position: { x: 100, y: 0 }, params: { bits: 4 } },
      ],
      wires: [],
    };

    const channels = deriveChannels(circuit);
    expect(channels).toHaveLength(1);
    expect(channels[0]?.componentId).toBe('sw1');
  });

  it('returns empty array for an empty circuit', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Empty',
      components: [],
      wires: [],
    };
    expect(deriveChannels(circuit)).toEqual([]);
    expect(channelsKey([])).toBe('');
  });

  it('changes channelsKey when a label changes, switch added, or order changes, and stays equal for value change', () => {
    const baseCircuit: Circuit = {
      version: 1,
      name: 'Key Test',
      components: [
        {
          id: 'sw1',
          type: 'inputSwitch',
          label: 'A',
          position: { x: 0, y: 0 },
          params: { value: false },
        },
        { id: 'led1', type: 'outputLed', label: 'Y', position: { x: 100, y: 0 }, params: {} },
      ],
      wires: [],
    };

    const key1 = channelsKey(deriveChannels(baseCircuit));

    // Value change only -> key stays same
    const valueChangedCircuit: Circuit = {
      ...baseCircuit,
      components: [
        { ...baseCircuit.components[0]!, params: { value: true } },
        baseCircuit.components[1]!,
      ],
    };
    const keyVal = channelsKey(deriveChannels(valueChangedCircuit));
    expect(keyVal).toBe(key1);

    // Label change -> key changes
    const labelChangedCircuit: Circuit = {
      ...baseCircuit,
      components: [{ ...baseCircuit.components[0]!, label: 'B' }, baseCircuit.components[1]!],
    };
    expect(channelsKey(deriveChannels(labelChangedCircuit))).not.toBe(key1);

    // Component added -> key changes
    const addedCircuit: Circuit = {
      ...baseCircuit,
      components: [
        ...baseCircuit.components,
        { id: 'sw2', type: 'inputSwitch', position: { x: 0, y: 50 }, params: {} },
      ],
    };
    expect(channelsKey(deriveChannels(addedCircuit))).not.toBe(key1);

    // Order change (position swap) -> key changes
    const reorderedCircuit: Circuit = {
      ...baseCircuit,
      components: [
        { ...baseCircuit.components[0]!, position: { x: 0, y: 100 } },
        { id: 'sw2', type: 'inputSwitch', position: { x: 0, y: 50 }, params: {} },
        baseCircuit.components[1]!,
      ],
    };
    expect(channelsKey(deriveChannels(reorderedCircuit))).not.toBe(key1);
  });
});
