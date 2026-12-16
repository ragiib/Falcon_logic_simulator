import { describe, expect, it } from 'vitest';
import {
  carryOverState,
  compileCircuitWithChips,
  createChipDefinition,
  createInitialState,
  flattenCircuit,
  getInputPinValue,
  pinKey,
  registerChip,
  settle,
  type ChipSource,
} from '@/engine';
import {
  comp,
  dffSource,
  halfAdderSource,
  passthroughSource,
  srLatchSource,
  w,
  wrapChipCircuit,
} from './chipTestUtils';

function buildAndRegister(source: ChipSource, name: string) {
  const res = createChipDefinition(source, name);
  if (!res.ok) throw new Error(res.error);
  const reg = registerChip(res.chip);
  if (!reg.ok) throw new Error(reg.error);
  return res.chip;
}

describe('flattenCircuit and compileCircuitWithChips', () => {
  it('flattens a half-adder chip, preserves outer ids, computes all 4 combinations, and populates pinAliases', () => {
    const ha = buildAndRegister(halfAdderSource(), 'HalfAdder Flatten');
    const { circuit, switchIds, ledIds } = wrapChipCircuit(ha, 'ha1');

    const flat = flattenCircuit(circuit);
    expect(flat.issues).toEqual([]);
    expect(flat.circuit.components.some((c) => c.type.startsWith('chip:'))).toBe(false);
    expect(flat.circuit.components.some((c) => c.id === 'ha1/sw_a' && c.type === 'chipPort')).toBe(
      true,
    );
    expect(
      flat.circuit.components.some((c) => c.id === 'ha1/led_sum' && c.type === 'chipPort'),
    ).toBe(true);
    // Outer component and wire ids preserved
    expect(flat.circuit.components.map((c) => c.id)).toContain('in_0');
    expect(flat.circuit.components.map((c) => c.id)).toContain('out_0');
    expect(flat.circuit.wires.map((wire) => wire.id)).toContain('wi_0');
    expect(flat.circuit.wires.map((wire) => wire.id)).toContain('wo_0');

    expect(flat.pinAliases).toEqual({
      [pinKey('ha1', 'i0')]: pinKey('ha1/sw_a', 'in'),
      [pinKey('ha1', 'i1')]: pinKey('ha1/sw_b', 'in'),
      [pinKey('ha1', 'o0')]: pinKey('ha1/led_sum', 'out'),
      [pinKey('ha1', 'o1')]: pinKey('ha1/led_carry', 'out'),
    });

    const cases: [boolean, boolean, number, number][] = [
      [false, false, 0, 0],
      [false, true, 1, 0],
      [true, false, 1, 0],
      [true, true, 0, 1],
    ];

    for (const [aVal, bVal, expectedSum, expectedCarry] of cases) {
      const testCircuit = wrapChipCircuit(ha, 'ha1', [aVal, bVal]).circuit;
      const compiled = compileCircuitWithChips(testCircuit);
      expect(compiled.issues).toEqual([]);
      const res = settle(compiled, createInitialState(compiled));
      expect(res.status).toBe('stable');
      expect(getInputPinValue(compiled, res.state, ledIds[0]!, 'in')).toBe(expectedSum);
      expect(getInputPinValue(compiled, res.state, ledIds[1]!, 'in')).toBe(expectedCarry);
    }
    expect(switchIds).toHaveLength(2);
  });

  it('keeps two instances of the same chip completely independent', () => {
    const ha = buildAndRegister(halfAdderSource(), 'HalfAdder Multi');
    const circuit = {
      components: [
        comp('a1', 'inputSwitch', 0, 0, { value: true }),
        comp('b1', 'inputSwitch', 0, 64, { value: false }),
        comp('ha_1', `chip:${ha.id}`, 160, 0, {}),
        comp('sum1', 'outputLed', 320, 0),
        comp('carry1', 'outputLed', 320, 64),

        comp('a2', 'inputSwitch', 0, 192, { value: true }),
        comp('b2', 'inputSwitch', 0, 256, { value: true }),
        comp('ha_2', `chip:${ha.id}`, 160, 192, {}),
        comp('sum2', 'outputLed', 320, 192),
        comp('carry2', 'outputLed', 320, 256),
      ],
      wires: [
        w('w1', 'a1.out', 'ha_1.i0'),
        w('w2', 'b1.out', 'ha_1.i1'),
        w('w3', 'ha_1.o0', 'sum1.in'),
        w('w4', 'ha_1.o1', 'carry1.in'),
        w('w5', 'a2.out', 'ha_2.i0'),
        w('w6', 'b2.out', 'ha_2.i1'),
        w('w7', 'ha_2.o0', 'sum2.in'),
        w('w8', 'ha_2.o1', 'carry2.in'),
      ],
    };

    const compiled = compileCircuitWithChips(circuit);
    expect(compiled.issues).toEqual([]);
    const res = settle(compiled, createInitialState(compiled));
    expect(res.status).toBe('stable');
    expect(getInputPinValue(compiled, res.state, 'sum1', 'in')).toBe(1);
    expect(getInputPinValue(compiled, res.state, 'carry1', 'in')).toBe(0);
    expect(getInputPinValue(compiled, res.state, 'sum2', 'in')).toBe(0);
    expect(getInputPinValue(compiled, res.state, 'carry2', 'in')).toBe(1);
  });

  it('expands nested chips recursively', () => {
    const innerHa = buildAndRegister(halfAdderSource(), 'Inner HA Nest');
    const outerSource: ChipSource = {
      components: [
        comp('sa', 'inputSwitch', 0, 0, undefined, 'A'),
        comp('sb', 'inputSwitch', 0, 64, undefined, 'B'),
        comp('u', `chip:${innerHa.id}`, 160, 0, {}),
        comp('lsum', 'outputLed', 320, 0, undefined, 'Sum'),
        comp('lcarry', 'outputLed', 320, 64, undefined, 'Carry'),
      ],
      wires: [
        w('nw1', 'sa.out', 'u.i0'),
        w('nw2', 'sb.out', 'u.i1'),
        w('nw3', 'u.o0', 'lsum.in'),
        w('nw4', 'u.o1', 'lcarry.in'),
      ],
    };
    const outerChip = buildAndRegister(outerSource, 'Outer Wrapper Nest');

    const baseCircuit = wrapChipCircuit(outerChip, 'b1').circuit;
    const flat = flattenCircuit(baseCircuit);
    expect(flat.issues).toEqual([]);
    expect(flat.circuit.components.some((c) => c.id === 'b1/u/xor1')).toBe(true);
    expect(flat.circuit.components.some((c) => c.id === 'b1/u/sw_a' && c.type === 'chipPort')).toBe(
      true,
    );

    const cases: [boolean, boolean, number, number][] = [
      [false, false, 0, 0],
      [false, true, 1, 0],
      [true, false, 1, 0],
      [true, true, 0, 1],
    ];
    for (const [aVal, bVal, sumVal, carryVal] of cases) {
      const c = wrapChipCircuit(outerChip, 'b1', [aVal, bVal]).circuit;
      const compiled = compileCircuitWithChips(c);
      expect(compiled.issues).toEqual([]);
      const res = settle(compiled, createInitialState(compiled));
      expect(res.status).toBe('stable');
      expect(getInputPinValue(compiled, res.state, 'out_0', 'in')).toBe(sumVal);
      expect(getInputPinValue(compiled, res.state, 'out_1', 'in')).toBe(carryVal);
    }
  });

  it('simulates a passthrough chip properly', () => {
    const pass = buildAndRegister(passthroughSource(), 'Passthrough');
    for (const v of [false, true, false]) {
      const { circuit } = wrapChipCircuit(pass, 'p1', [v]);
      const compiled = compileCircuitWithChips(circuit);
      const res = settle(compiled, createInitialState(compiled));
      expect(res.status).toBe('stable');
      expect(getInputPinValue(compiled, res.state, 'out_0', 'in')).toBe(v ? 1 : 0);
    }
  });

  it('carries over sequential state across phases for a DFF chip', () => {
    const dffChip = buildAndRegister(dffSource(), 'DFF Chip');
    const phases: { d: boolean; clk: boolean; expectedQ: number }[] = [
      { d: true, clk: false, expectedQ: 0 },
      { d: true, clk: true, expectedQ: 1 },
      { d: false, clk: true, expectedQ: 1 },
      { d: false, clk: false, expectedQ: 1 },
      { d: false, clk: true, expectedQ: 0 },
    ];

    let prevCompiled = compileCircuitWithChips(
      wrapChipCircuit(dffChip, 'd1', [false, false]).circuit,
    );
    let prevState = createInitialState(prevCompiled);

    for (const phase of phases) {
      const nextCircuit = wrapChipCircuit(dffChip, 'd1', [phase.d, phase.clk]).circuit;
      const nextCompiled = compileCircuitWithChips(nextCircuit);
      expect(nextCompiled.issues).toEqual([]);
      const base = carryOverState(prevCompiled, prevState, nextCompiled);
      const settled = settle(nextCompiled, base);
      expect(settled.status).toBe('stable');
      expect(getInputPinValue(nextCompiled, settled.state, 'out_0', 'in')).toBe(phase.expectedQ);
      prevCompiled = nextCompiled;
      prevState = settled.state;
    }
  });

  it('carries over latch state across phases for an SR-latch chip', () => {
    const srChip = buildAndRegister(srLatchSource(), 'SR Latch Chip');
    const phases: { s: boolean; r: boolean; expectedQ: number }[] = [
      { s: true, r: false, expectedQ: 1 },
      { s: false, r: false, expectedQ: 1 },
      { s: false, r: true, expectedQ: 0 },
      { s: false, r: false, expectedQ: 0 },
    ];

    let prevCompiled = compileCircuitWithChips(
      wrapChipCircuit(srChip, 'sr1', [false, false]).circuit,
    );
    let prevState = createInitialState(prevCompiled);

    for (const phase of phases) {
      const nextCircuit = wrapChipCircuit(srChip, 'sr1', [phase.s, phase.r]).circuit;
      const nextCompiled = compileCircuitWithChips(nextCircuit);
      expect(nextCompiled.issues).toEqual([]);
      const base = carryOverState(prevCompiled, prevState, nextCompiled);
      const settled = settle(nextCompiled, base);
      expect(settled.status).toBe('stable');
      expect(getInputPinValue(nextCompiled, settled.state, 'out_0', 'in')).toBe(phase.expectedQ);
      prevCompiled = nextCompiled;
      prevState = settled.state;
    }
  });

  it('handles maxDepth, maxComponents, unknown chips, invalid wires, and avoids mutating input', () => {
    const ha = buildAndRegister(halfAdderSource(), 'HalfAdder Limits');
    const { circuit } = wrapChipCircuit(ha, 'ha1', [true, false]);
    const snapshot = JSON.stringify(circuit);

    // maxDepth: 0
    const depthLimited = flattenCircuit(circuit, { maxDepth: 0 });
    expect(depthLimited.issues).toHaveLength(1);
    expect(depthLimited.issues[0]?.kind).toBe('chipLimit');
    expect(
      depthLimited.circuit.components.some((c) => c.id === 'ha1' && c.type === `chip:${ha.id}`),
    ).toBe(true);
    expect(() => compileCircuitWithChips(depthLimited.circuit)).not.toThrow();

    // maxComponents: 3
    const sizeLimited = flattenCircuit(circuit, { maxComponents: 3 });
    expect(sizeLimited.issues).toHaveLength(1);
    expect(sizeLimited.issues[0]?.kind).toBe('chipLimit');
    expect(
      sizeLimited.circuit.components.some((c) => c.id === 'ha1' && c.type === `chip:${ha.id}`),
    ).toBe(true);

    // Unknown chip type
    const unknownChipCircuit = {
      components: [comp('u', 'chip:zzz', 0, 0)],
      wires: [],
    };
    const unknownCompiled = compileCircuitWithChips(unknownChipCircuit);
    expect(unknownCompiled.issues.some((i) => i.kind === 'unknownComponentType')).toBe(true);

    // Wire to nonexistent chip pin
    const badPinCircuit = {
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        comp('ha1', `chip:${ha.id}`, 160, 0, {}),
        comp('led', 'outputLed', 320, 0),
      ],
      wires: [w('bad1', 'sw.out', 'ha1.i99'), w('good', 'ha1.o0', 'led.in')],
    };
    const badPinCompiled = compileCircuitWithChips(badPinCircuit);
    expect(badPinCompiled.issues.some((i) => i.kind === 'invalidWire')).toBe(true);
    expect(badPinCompiled.wires.some((wire) => wire.id === 'bad1')).toBe(false);
    expect(badPinCompiled.wires.some((wire) => wire.id === 'good')).toBe(true);

    // Input circuit never mutated
    expect(JSON.stringify(circuit)).toBe(snapshot);
  });
});
