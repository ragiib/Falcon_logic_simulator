import { describe, expect, it } from 'vitest';
import {
  computeChipId,
  createChipDefinition,
  verifyChipDefinition,
  type ChipDefinition,
  type ChipSource,
} from '@/engine/chips';
import { comp, halfAdderSource, passthroughSource, w } from './chipTestUtils';

describe('createChipDefinition', () => {
  it('creates a half-adder chip with ordered ports and labels', () => {
    const res = createChipDefinition(halfAdderSource(), 'Half Adder');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.chip.id).toMatch(/^[0-9a-f]{14}$/);
    expect(res.chip.name).toBe('Half Adder');
    expect(res.chip.inputs).toEqual([
      { pinId: 'i0', label: 'A', componentId: 'sw_a' },
      { pinId: 'i1', label: 'B', componentId: 'sw_b' },
    ]);
    expect(res.chip.outputs).toEqual([
      { pinId: 'o0', label: 'Sum', componentId: 'led_sum' },
      { pinId: 'o1', label: 'Carry', componentId: 'led_carry' },
    ]);
  });

  it('orders ports by position (y asc, x asc, original order) regardless of source order', () => {
    const src: ChipSource = {
      components: [
        comp('sw_b', 'inputSwitch', 0, 64, undefined, 'B'),
        comp('sw_a2', 'inputSwitch', 64, 0, undefined, 'A2'),
        comp('sw_a1', 'inputSwitch', 0, 0, undefined, 'A1'),
        comp('led2', 'outputLed', 200, 64, undefined, 'Out2'),
        comp('led1', 'outputLed', 200, 0, undefined, 'Out1'),
      ],
      wires: [],
    };
    const res = createChipDefinition(src, 'Order Test');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.chip.inputs.map((p) => [p.pinId, p.label, p.componentId])).toEqual([
      ['i0', 'A1', 'sw_a1'],
      ['i1', 'A2', 'sw_a2'],
      ['i2', 'B', 'sw_b'],
    ]);
    expect(res.chip.outputs.map((p) => [p.pinId, p.label, p.componentId])).toEqual([
      ['o0', 'Out1', 'led1'],
      ['o1', 'Out2', 'led2'],
    ]);
  });

  it('assigns IN1/OUT1 to unlabeled ports and deduplicates repeated labels', () => {
    const src: ChipSource = {
      components: [
        comp('sw1', 'inputSwitch', 0, 0),
        comp('sw2', 'inputSwitch', 0, 64, undefined, '  '),
        comp('sw3', 'inputSwitch', 0, 128, undefined, 'X'),
        comp('sw4', 'inputSwitch', 0, 192, undefined, 'X'),
        comp('sw5', 'inputSwitch', 0, 256, undefined, 'X (2)'),
        comp('sw6', 'inputSwitch', 0, 320, undefined, 'X'),
        comp('led1', 'outputLed', 160, 0),
        comp('led2', 'outputLed', 160, 64, undefined, 'Y'),
        comp('led3', 'outputLed', 160, 128, undefined, 'Y'),
      ],
      wires: [],
    };
    const res = createChipDefinition(src, 'Labels');
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.chip.inputs.map((p) => p.label)).toEqual([
      'IN1',
      'IN2',
      'X',
      'X (2)',
      'X (2) (2)',
      'X (3)',
    ]);
    expect(res.chip.outputs.map((p) => p.label)).toEqual(['OUT1', 'Y', 'Y (2)']);
  });

  it('produces content-addressed ids matching canonical rules', () => {
    const a = createChipDefinition(halfAdderSource(), 'Half Adder');
    const b = createChipDefinition(halfAdderSource(), 'Half Adder');
    expect(a.ok && b.ok).toBe(true);
    if (!a.ok || !b.ok) return;
    expect(a.chip.id).toBe(b.chip.id);

    // Changing gate type changes id
    const modifiedGate = halfAdderSource();
    modifiedGate.components = modifiedGate.components.map((c) =>
      c.id === 'and1' ? { ...c, type: 'nand' } : c,
    );
    const c = createChipDefinition(modifiedGate, 'Half Adder');
    expect(c.ok).toBe(true);
    if (c.ok) {
      expect(c.chip.id).not.toBe(a.chip.id);
    }

    // Changing name changes id
    const d = createChipDefinition(halfAdderSource(), 'Renamed Half Adder');
    expect(d.ok).toBe(true);
    if (d.ok) {
      expect(d.chip.id).not.toBe(a.chip.id);
    }

    // Port switch values (true vs false) do NOT change id
    const flippedSwitch = halfAdderSource();
    flippedSwitch.components = flippedSwitch.components.map((item) =>
      item.id === 'sw_a' ? { ...item, params: { value: true } } : item,
    );
    const e = createChipDefinition(flippedSwitch, 'Half Adder');
    expect(e.ok).toBe(true);
    if (e.ok) {
      expect(e.chip.id).toBe(a.chip.id);
      const swA = e.chip.components.find((compItem) => compItem.id === 'sw_a');
      expect(swA?.params.value).toBe(false);
    }

    // Params key order does NOT change id
    const s1: ChipSource = {
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        {
          id: 'c1',
          type: 'counter',
          position: { x: 100, y: 0 },
          params: { bits: 4, upDown: true },
        },
        comp('led', 'outputLed', 200, 0),
      ],
      wires: [],
    };
    const s2: ChipSource = {
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        {
          id: 'c1',
          type: 'counter',
          position: { x: 100, y: 0 },
          params: { upDown: true, bits: 4 },
        },
        comp('led', 'outputLed', 200, 0),
      ],
      wires: [],
    };
    const r1 = createChipDefinition(s1, 'KeyOrder');
    const r2 = createChipDefinition(s2, 'KeyOrder');
    expect(r1.ok && r2.ok).toBe(true);
    if (r1.ok && r2.ok) {
      expect(r1.chip.id).toBe(r2.chip.id);
    }
  });

  it('rejects all invalid sources and names with clear messages', () => {
    const valid = passthroughSource();

    expect(createChipDefinition(valid, '   ')).toEqual({
      ok: false,
      error: 'Give the chip a name.',
    });

    expect(createChipDefinition(valid, 'a'.repeat(41))).toEqual({
      ok: false,
      error: 'Chip names can be at most 40 characters.',
    });

    const withClock: ChipSource = {
      components: [
        comp('clk', 'clock', 0, 0),
        comp('sw', 'inputSwitch', 0, 64),
        comp('led', 'outputLed', 160, 0),
      ],
      wires: [],
    };
    expect(createChipDefinition(withClock, 'ClockChip')).toEqual({
      ok: false,
      error: 'Chips cannot contain a Clock. Use an Input Switch pin to bring a clock in.',
    });

    const withChipPort: ChipSource = {
      components: [
        comp('cp', 'chipPort', 0, 0),
        comp('sw', 'inputSwitch', 0, 64),
        comp('led', 'outputLed', 160, 0),
      ],
      wires: [],
    };
    expect(createChipDefinition(withChipPort, 'PortChip')).toEqual({
      ok: false,
      error: 'chipPort is internal and cannot be used inside a chip.',
    });

    const withUnknown: ChipSource = {
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        comp('u', 'nonexistentGate', 80, 0),
        comp('led', 'outputLed', 160, 0),
      ],
      wires: [],
    };
    expect(createChipDefinition(withUnknown, 'UnknownChip')).toEqual({
      ok: false,
      error: 'Unknown component type: nonexistentGate',
    });

    const doublyDriven: ChipSource = {
      components: [
        comp('sw1', 'inputSwitch', 0, 0),
        comp('sw2', 'inputSwitch', 0, 64),
        comp('led', 'outputLed', 160, 0),
      ],
      wires: [w('w1', 'sw1.out', 'led.in'), w('w2', 'sw2.out', 'led.in')],
    };
    const issueRes = createChipDefinition(doublyDriven, 'DoublyDriven');
    expect(issueRes.ok).toBe(false);
    if (!issueRes.ok) {
      expect(issueRes.error).toMatch(/^Fix the circuit issues first:/);
    }

    const noInputs: ChipSource = {
      components: [comp('led', 'outputLed', 0, 0)],
      wires: [],
    };
    expect(createChipDefinition(noInputs, 'NoIn')).toEqual({
      ok: false,
      error: 'A chip needs at least one Input Switch (its input pins).',
    });

    const noOutputs: ChipSource = {
      components: [comp('sw', 'inputSwitch', 0, 0)],
      wires: [],
    };
    expect(createChipDefinition(noOutputs, 'NoOut')).toEqual({
      ok: false,
      error: 'A chip needs at least one Output LED (its output pins).',
    });

    const tooManyInputs: ChipSource = {
      components: [
        ...Array.from({ length: 33 }, (_, i) => comp(`sw_${i}`, 'inputSwitch', 0, i * 16)),
        comp('led', 'outputLed', 160, 0),
      ],
      wires: [],
    };
    expect(createChipDefinition(tooManyInputs, 'TooMany')).toEqual({
      ok: false,
      error: 'A chip can have at most 32 input pins and 32 output pins.',
    });
  });

  it('verifies valid definitions and rejects tampered ones', () => {
    const created = createChipDefinition(halfAdderSource(), 'Half Adder');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const chip = created.chip;

    expect(verifyChipDefinition(chip)).toEqual({ ok: true });

    // Tampered name -> id mismatch
    expect(verifyChipDefinition({ ...chip, name: 'Tampered' })).toEqual({
      ok: false,
      error: 'Chip id does not match its contents.',
    });

    // Missing port component
    const missingPort: ChipDefinition = {
      ...chip,
      inputs: [{ pinId: 'i0', label: 'A', componentId: 'missing_sw' }, chip.inputs[1]!],
    };
    missingPort.id = computeChipId({ ...missingPort });
    expect(verifyChipDefinition(missingPort).ok).toBe(false);

    // Port of wrong type
    const wrongType: ChipDefinition = {
      ...chip,
      inputs: [{ pinId: 'i0', label: 'A', componentId: 'xor1' }, chip.inputs[1]!],
    };
    expect(verifyChipDefinition(wrongType).ok).toBe(false);

    // Duplicate port pinIds
    const dupPin: ChipDefinition = {
      ...chip,
      inputs: [
        { pinId: 'i0', label: 'A', componentId: 'sw_a' },
        { pinId: 'i0', label: 'B', componentId: 'sw_b' },
      ],
    };
    expect(verifyChipDefinition(dupPin).ok).toBe(false);

    // Wire endpoint to missing component
    const badWire: ChipDefinition = {
      ...chip,
      wires: [...chip.wires, w('bad', 'missing.out', 'led_sum.in')],
    };
    expect(verifyChipDefinition(badWire).ok).toBe(false);
  });
});
