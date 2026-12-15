import { describe, expect, it } from 'vitest';
import type { Circuit } from '@/model/types';
import { validateConnection } from '@/model/connections';

describe('validateConnection', () => {
  const baseCircuit: Circuit = {
    version: 1,
    name: 'Test Circuit',
    components: [
      {
        id: 'sw1',
        type: 'inputSwitch',
        position: { x: 0, y: 0 },
        params: { value: false },
      },
      {
        id: 'and1',
        type: 'and',
        position: { x: 100, y: 0 },
        params: { inputs: 2 },
      },
      {
        id: 'led1',
        type: 'outputLed',
        position: { x: 200, y: 0 },
        params: {},
      },
      {
        id: 'unknown1',
        type: 'nonExistentType',
        position: { x: 300, y: 0 },
        params: {},
      },
    ],
    wires: [],
  };

  it('accepts valid output to input connection', () => {
    const result = validateConnection(
      baseCircuit,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'and1', pinId: 'in0' },
    );
    expect(result.ok).toBe(true);
  });

  it('rejects connection if source component is missing', () => {
    const result = validateConnection(
      baseCircuit,
      { componentId: 'missingComp', pinId: 'out' },
      { componentId: 'and1', pinId: 'in0' },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('Source component "missingComp" does not exist');
    }
  });

  it('rejects connection if target component is missing', () => {
    const result = validateConnection(
      baseCircuit,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'missingTarget', pinId: 'in0' },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('Target component "missingTarget" does not exist');
    }
  });

  it('rejects connection if component type is unknown', () => {
    const resultFrom = validateConnection(
      baseCircuit,
      { componentId: 'unknown1', pinId: 'out' },
      { componentId: 'and1', pinId: 'in0' },
    );
    expect(resultFrom.ok).toBe(false);
    if (!resultFrom.ok) {
      expect(resultFrom.reason).toContain('Unknown source component type');
    }

    const resultTo = validateConnection(
      baseCircuit,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'unknown1', pinId: 'in0' },
    );
    expect(resultTo.ok).toBe(false);
    if (!resultTo.ok) {
      expect(resultTo.reason).toContain('Unknown target component type');
    }
  });

  it('rejects connection when from-pin is an input pin', () => {
    const result = validateConnection(
      baseCircuit,
      { componentId: 'and1', pinId: 'in0' },
      { componentId: 'led1', pinId: 'in' },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('not a valid output pin');
    }
  });

  it('rejects connection when to-pin is an output pin', () => {
    const result = validateConnection(
      baseCircuit,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'and1', pinId: 'out' },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toContain('not a valid input pin');
    }
  });

  it('rejects connection when pin does not exist', () => {
    const resultFrom = validateConnection(
      baseCircuit,
      { componentId: 'sw1', pinId: 'invalidPin' },
      { componentId: 'and1', pinId: 'in0' },
    );
    expect(resultFrom.ok).toBe(false);

    const resultTo = validateConnection(
      baseCircuit,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'and1', pinId: 'invalidPin' },
    );
    expect(resultTo.ok).toBe(false);
  });

  it('rejects same-component self-connection on combinational gates and blocks', () => {
    const result = validateConnection(
      baseCircuit,
      { componentId: 'and1', pinId: 'out' },
      { componentId: 'and1', pinId: 'in0' },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('A component cannot connect to itself');
    }

    const muxCircuit: Circuit = {
      version: 1,
      name: 'Mux Self Test',
      components: [
        { id: 'mux1', type: 'mux', position: { x: 0, y: 0 }, params: { selectBits: 1 } },
      ],
      wires: [],
    };
    const muxResult = validateConnection(
      muxCircuit,
      { componentId: 'mux1', pinId: 'y' },
      { componentId: 'mux1', pinId: 'd0' },
    );
    expect(muxResult.ok).toBe(false);
    if (!muxResult.ok) {
      expect(muxResult.reason).toBe('A component cannot connect to itself');
    }
  });

  it('allows output-to-input self-connection on sequential components while enforcing other rules', () => {
    const seqCircuit: Circuit = {
      version: 1,
      name: 'Sequential Self Wiring',
      components: [
        { id: 'dff1', type: 'dff', position: { x: 0, y: 0 }, params: { asyncControls: false } },
        { id: 'ctr1', type: 'counter', position: { x: 120, y: 0 }, params: { bits: 2 } },
      ],
      wires: [],
    };

    // dff.qn -> dff.d is accepted
    expect(
      validateConnection(
        seqCircuit,
        { componentId: 'dff1', pinId: 'qn' },
        { componentId: 'dff1', pinId: 'd' },
      ).ok,
    ).toBe(true);

    // dff.qn -> dff.qn (output to output) is rejected
    const outToOut = validateConnection(
      seqCircuit,
      { componentId: 'dff1', pinId: 'qn' },
      { componentId: 'dff1', pinId: 'qn' },
    );
    expect(outToOut.ok).toBe(false);

    // dff.q -> dff.d when dff.d is already driven is rejected
    const drivenCircuit: Circuit = {
      ...seqCircuit,
      wires: [
        {
          id: 'w1',
          from: { componentId: 'dff1', pinId: 'qn' },
          to: { componentId: 'dff1', pinId: 'd' },
        },
      ],
    };
    const alreadyDriven = validateConnection(
      drivenCircuit,
      { componentId: 'dff1', pinId: 'q' },
      { componentId: 'dff1', pinId: 'd' },
    );
    expect(alreadyDriven.ok).toBe(false);
    if (!alreadyDriven.ok) {
      expect(alreadyDriven.reason).toBe('This input already has a wire');
    }

    // counter.q0 -> counter.clk is accepted
    expect(
      validateConnection(
        seqCircuit,
        { componentId: 'ctr1', pinId: 'q0' },
        { componentId: 'ctr1', pinId: 'clk' },
      ).ok,
    ).toBe(true);
  });

  it('rejects second wire into the same input pin while accepting different input on same component', () => {
    const circuitWithWire: Circuit = {
      ...baseCircuit,
      wires: [
        {
          id: 'w1',
          from: { componentId: 'sw1', pinId: 'out' },
          to: { componentId: 'and1', pinId: 'in0' },
        },
      ],
    };

    // Connecting to in0 again should fail
    const resultSameInput = validateConnection(
      circuitWithWire,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'and1', pinId: 'in0' },
    );
    expect(resultSameInput.ok).toBe(false);
    if (!resultSameInput.ok) {
      expect(resultSameInput.reason).toBe('This input already has a wire');
    }

    // Connecting to in1 on the same and1 component should succeed
    const resultOtherInput = validateConnection(
      circuitWithWire,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'and1', pinId: 'in1' },
    );
    expect(resultOtherInput.ok).toBe(true);
  });

  it('accepts one output fanning out to two different inputs', () => {
    const circuitWithWire: Circuit = {
      ...baseCircuit,
      wires: [
        {
          id: 'w1',
          from: { componentId: 'sw1', pinId: 'out' },
          to: { componentId: 'and1', pinId: 'in0' },
        },
      ],
    };

    const fanOutResult = validateConnection(
      circuitWithWire,
      { componentId: 'sw1', pinId: 'out' },
      { componentId: 'and1', pinId: 'in1' },
    );
    expect(fanOutResult.ok).toBe(true);
  });
});
