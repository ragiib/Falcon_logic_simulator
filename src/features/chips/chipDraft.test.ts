import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, type Circuit } from '@/model';
import { comp, halfAdderSource } from '@/engine/chips/chipTestUtils';
import { buildChipSource, previewChip } from './chipDraft';

function halfAdderCircuit(): Circuit {
  const src = halfAdderSource();
  return {
    version: CURRENT_SCHEMA_VERSION,
    name: 'Half Adder',
    components: [...src.components],
    wires: [...src.wires],
  };
}

describe('chipDraft', () => {
  it('buildChipSource deep-copies components and wires without mutating the circuit', () => {
    const circuit = halfAdderCircuit();
    const src = buildChipSource(circuit);

    src.components[0]!.position.x = 999;
    src.components[0]!.params.value = true;
    src.components[0]!.label = 'Mutated';
    src.wires[0]!.to.pinId = 'in99';

    expect(circuit.components[0]?.position.x).toBe(0);
    expect(circuit.components[0]?.params.value).toBe(false);
    expect(circuit.components[0]?.label).toBe('A');
    expect(circuit.wires[0]?.to.pinId).toBe('in0');
  });

  it('previewChip succeeds for a valid half-adder circuit', () => {
    const res = previewChip(halfAdderCircuit(), 'HA');
    expect(res.inputs).toEqual([{ label: 'A' }, { label: 'B' }]);
    expect(res.outputs).toEqual([{ label: 'Sum' }, { label: 'Carry' }]);
    expect(res.error).toBeNull();
    expect(res.chipId).toMatch(/^[0-9a-f]{14}$/);
  });

  it('keeps port preview when the only error is an empty name', () => {
    const res = previewChip(halfAdderCircuit(), '   ');
    expect(res.error).toBe('Give the chip a name.');
    expect(res.chipId).toBeNull();
    expect(res.inputs).toEqual([{ label: 'A' }, { label: 'B' }]);
    expect(res.outputs).toEqual([{ label: 'Sum' }, { label: 'Carry' }]);
  });

  it('returns the clock error with empty ports when the circuit contains a clock', () => {
    const circuit: Circuit = {
      version: CURRENT_SCHEMA_VERSION,
      name: 'Clock Circuit',
      components: [
        comp('clk', 'clock', 0, 0),
        comp('sw', 'inputSwitch', 0, 64),
        comp('led', 'outputLed', 160, 0),
      ],
      wires: [],
    };
    const res = previewChip(circuit, 'WithClock');
    expect(res).toEqual({
      inputs: [],
      outputs: [],
      error: 'Chips cannot contain a Clock. Use an Input Switch pin to bring a clock in.',
      chipId: null,
    });
  });

  it('returns missing-switch error when there are no input switches', () => {
    const circuit: Circuit = {
      version: CURRENT_SCHEMA_VERSION,
      name: 'No Switches',
      components: [comp('led', 'outputLed', 160, 0)],
      wires: [],
    };
    const res = previewChip(circuit, 'NoSwitches');
    expect(res).toEqual({
      inputs: [],
      outputs: [],
      error: 'A chip needs at least one Input Switch (its input pins).',
      chipId: null,
    });
  });

  it('previews an unwired switch and LED cleanly', () => {
    const circuit: Circuit = {
      version: CURRENT_SCHEMA_VERSION,
      name: 'Unwired',
      components: [
        comp('sw', 'inputSwitch', 0, 0, undefined, 'In'),
        comp('led', 'outputLed', 160, 0, undefined, 'Out'),
      ],
      wires: [],
    };
    const res = previewChip(circuit, 'Unwired');
    expect(res.error).toBeNull();
    expect(res.inputs).toEqual([{ label: 'In' }]);
    expect(res.outputs).toEqual([{ label: 'Out' }]);
    expect(res.chipId).toMatch(/^[0-9a-f]{14}$/);
  });

  it('never throws on an empty circuit', () => {
    const empty: Circuit = {
      version: CURRENT_SCHEMA_VERSION,
      name: 'Empty',
      components: [],
      wires: [],
    };
    const res = previewChip(empty, '');
    expect(res.inputs).toEqual([]);
    expect(res.outputs).toEqual([]);
    expect(typeof res.error).toBe('string');
    expect(res.chipId).toBeNull();
  });
});
