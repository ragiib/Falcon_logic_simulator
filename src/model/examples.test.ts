import { describe, expect, it } from 'vitest';
import {
  carryOverState,
  compileCircuit,
  createInitialState,
  generateTruthTable,
  getInputPinValue,
  hasComponent,
  settle,
  type CompiledCircuit,
  type SimState,
} from '@/engine';
import { deserializeCircuit, findUnconnectedPins, serializeCircuit, type Circuit } from '@/model';
import { examples, getExample } from './examples';

function withParams(circuit: Circuit, updates: Record<string, Record<string, boolean>>): Circuit {
  return {
    ...circuit,
    components: circuit.components.map((c) => {
      const patch = updates[c.id];
      if (!patch) return c;
      return { ...c, params: { ...c.params, ...patch } };
    }),
  };
}

function stepPhase(
  prevComp: CompiledCircuit | null,
  prevState: SimState | null,
  circuit: Circuit,
): { comp: CompiledCircuit; state: SimState } {
  const nextComp = compileCircuit(circuit);
  const startState =
    prevComp && prevState
      ? carryOverState(prevComp, prevState, nextComp)
      : createInitialState(nextComp);
  const res = settle(nextComp, startState);
  expect(res.status).toBe('stable');
  return { comp: nextComp, state: res.state };
}

describe('examples', () => {
  it('contains all 12 examples in exact id order with unique ids and names', () => {
    expect(examples).toHaveLength(12);
    const expectedIds = [
      'basicGates',
      'nandUniversal',
      'halfAdder',
      'fullAdder',
      'mux4',
      'decoder24',
      'comparator2',
      'srLatch',
      'dFlipFlop',
      'toggleFf',
      'counter4',
      'shift4',
    ];
    expect(examples.map((e) => e.id)).toEqual(expectedIds);
    expect(new Set(examples.map((e) => e.id)).size).toBe(12);

    const names = examples.map((e) => e.name.trim());
    for (const name of names) {
      expect(name.length).toBeGreaterThan(0);
    }
    expect(new Set(names).size).toBe(12);
    expect(getExample('basicGates')?.name).toBe('Basic gates');
    expect(getExample('nonExistent')).toBeUndefined();
  });

  it('validates serialization, compilation, unconnected pins, grid positions, and labels for every example', () => {
    // Documented intentionally unconnected outputs:
    // - toggleFf: tff1.qn is not wired (only Q and CLK LEDs are shown)
    const allowedUnconnected = new Set(['toggleFf:tff1:qn']);

    for (const ex of examples) {
      const c = ex.circuit;
      expect(c.name).toBe(ex.name);

      // Round-trip serialization with 0 warnings
      const json = serializeCircuit(c);
      const des = deserializeCircuit(json);
      expect(des.ok).toBe(true);
      if (des.ok) {
        expect(des.warnings).toEqual([]);
        expect(des.circuit).toEqual(c);
      }

      // Compile with 0 issues
      const compiled = compileCircuit(c);
      expect(compiled.issues).toEqual([]);

      // Unconnected pin warnings check
      const warnings = findUnconnectedPins(c);
      const unexpected = warnings.filter(
        (w) => !allowedUnconnected.has(`${ex.id}:${w.componentId}:${w.pinId}`),
      );
      expect(unexpected).toEqual([]);

      // Components registered, grid aligned, switch/LED labels non-empty, clock starts false
      for (const comp of c.components) {
        expect(hasComponent(comp.type)).toBe(true);
        expect(comp.position.x % 16).toBe(0);
        expect(comp.position.y % 16).toBe(0);
        if (comp.type === 'inputSwitch' || comp.type === 'outputLed') {
          expect(comp.label?.trim().length ?? 0).toBeGreaterThan(0);
        }
        if (comp.type === 'clock') {
          expect(comp.params['value']).toBe(false);
        }
      }
    }
  });

  describe('behavior verification', () => {
    it('basicGates truth table matches AND, OR, XOR', () => {
      const res = generateTruthTable(getExample('basicGates')!.circuit);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.inputs.map((i) => i.name)).toEqual(['A', 'B']);
      expect(res.outputs.map((o) => o.name)).toEqual(['A AND B', 'A OR B', 'A XOR B']);
      expect(res.rows).toEqual([
        { inputs: [0, 0], outputs: [0, 0, 0] },
        { inputs: [0, 1], outputs: [0, 1, 1] },
        { inputs: [1, 0], outputs: [0, 1, 1] },
        { inputs: [1, 1], outputs: [1, 1, 0] },
      ]);
    });

    it('nandUniversal truth table matches NOT A, A AND B, A OR B', () => {
      const res = generateTruthTable(getExample('nandUniversal')!.circuit);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.inputs.map((i) => i.name)).toEqual(['A', 'B']);
      expect(res.outputs.map((o) => o.name)).toEqual(['NOT A', 'A AND B', 'A OR B']);
      expect(res.rows).toEqual([
        { inputs: [0, 0], outputs: [1, 0, 0] },
        { inputs: [0, 1], outputs: [1, 0, 1] },
        { inputs: [1, 0], outputs: [0, 0, 1] },
        { inputs: [1, 1], outputs: [0, 1, 1] },
      ]);
    });

    it('halfAdder and fullAdder produce exact addition truth tables', () => {
      const ha = generateTruthTable(getExample('halfAdder')!.circuit);
      expect(ha.ok).toBe(true);
      if (ha.ok) {
        expect(ha.rows).toEqual([
          { inputs: [0, 0], outputs: [0, 0] },
          { inputs: [0, 1], outputs: [1, 0] },
          { inputs: [1, 0], outputs: [1, 0] },
          { inputs: [1, 1], outputs: [0, 1] },
        ]);
      }

      const fa = generateTruthTable(getExample('fullAdder')!.circuit);
      expect(fa.ok).toBe(true);
      if (fa.ok) {
        expect(fa.rows).toHaveLength(8);
        for (const row of fa.rows) {
          const sum = row.inputs[0]! + row.inputs[1]! + row.inputs[2]!;
          expect(row.outputs).toEqual([sum % 2, sum >= 2 ? 1 : 0]);
        }
      }
    });

    it('mux4 matches selected data input across all 64 input combinations', () => {
      const res = generateTruthTable(getExample('mux4')!.circuit);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.rows).toHaveLength(64);
      // Inputs sorted by y: D0, D1, D2, D3, S0, S1
      expect(res.inputs.map((i) => i.name)).toEqual(['D0', 'D1', 'D2', 'D3', 'S0', 'S1']);
      for (const row of res.rows) {
        const s0 = row.inputs[4]!;
        const s1 = row.inputs[5]!;
        const sel = (s1 << 1) | s0;
        expect(row.outputs[0]).toBe(row.inputs[sel]);
      }
    });

    it('decoder24 produces one-hot outputs for all 4 addresses', () => {
      const res = generateTruthTable(getExample('decoder24')!.circuit);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.inputs.map((i) => i.name)).toEqual(['A0', 'A1']);
      expect(res.rows).toEqual([
        { inputs: [0, 0], outputs: [1, 0, 0, 0] }, // A=0
        { inputs: [0, 1], outputs: [0, 0, 1, 0] }, // A1=1, A0=0 -> 2
        { inputs: [1, 0], outputs: [0, 1, 0, 0] }, // A1=0, A0=1 -> 1
        { inputs: [1, 1], outputs: [0, 0, 0, 1] }, // A=3
      ]);
    });

    it('comparator2 evaluates all 16 (A, B) pairs accurately', () => {
      const res = generateTruthTable(getExample('comparator2')!.circuit);
      expect(res.ok).toBe(true);
      if (!res.ok) return;
      expect(res.inputs.map((i) => i.name)).toEqual(['A0', 'A1', 'B0', 'B1']);
      expect(res.rows).toHaveLength(16);
      for (const row of res.rows) {
        const a = row.inputs[0]! | (row.inputs[1]! << 1);
        const b = row.inputs[2]! | (row.inputs[3]! << 1);
        expect(row.outputs).toEqual([a > b ? 1 : 0, a === b ? 1 : 0, a < b ? 1 : 0]);
      }
    });

    it('srLatch powers on stable with Q=1, holds, resets, and rejects truth table', () => {
      const base = getExample('srLatch')!.circuit;
      const tt = generateTruthTable(base);
      expect(tt.ok).toBe(false);
      if (!tt.ok) expect(tt.reason).toBe('notCombinational');

      // Power-on (S=1, R=0) -> Q=1, Qbar=0
      let { comp, state } = stepPhase(null, null, base);
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(1);
      expect(getInputPinValue(comp, state, 'led_qbar', 'in')).toBe(0);

      // Hold (S=0, R=0) -> Q stays 1
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_s: { value: false }, sw_r: { value: false } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(1);

      // Reset (S=0, R=1) -> Q=0, Qbar=1
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_s: { value: false }, sw_r: { value: true } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(0);
      expect(getInputPinValue(comp, state, 'led_qbar', 'in')).toBe(1);

      // Hold (S=0, R=0) -> Q stays 0
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_s: { value: false }, sw_r: { value: false } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(0);
    });

    it('dFlipFlop captures D on rising edge only', () => {
      const base = getExample('dFlipFlop')!.circuit;
      let { comp, state } = stepPhase(null, null, base);
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(0);

      // D=1, clk 0->1 -> Q=1
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_d: { value: true }, clk1: { value: true } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(1);

      // D=0, clk held 1 -> Q stays 1
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_d: { value: false }, clk1: { value: true } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(1);

      // clk 1->0 -> Q stays 1
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_d: { value: false }, clk1: { value: false } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(1);

      // clk 0->1 -> Q=0
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_d: { value: false }, clk1: { value: true } }),
      ));
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(0);
    });

    it('toggleFf flips Q on each of 4 rising clock edges', () => {
      const base = getExample('toggleFf')!.circuit;
      let { comp, state } = stepPhase(null, null, base);
      expect(getInputPinValue(comp, state, 'led_q', 'in')).toBe(0);

      const qAfterEdges: number[] = [];
      for (let i = 0; i < 4; i++) {
        ({ comp, state } = stepPhase(comp, state, withParams(base, { clk1: { value: true } })));
        qAfterEdges.push(getInputPinValue(comp, state, 'led_q', 'in'));
        ({ comp, state } = stepPhase(comp, state, withParams(base, { clk1: { value: false } })));
      }
      expect(qAfterEdges).toEqual([1, 0, 1, 0]);
    });

    it('counter4 counts 0..16 mod 16 across clock pulses', () => {
      const base = getExample('counter4')!.circuit;
      const readLeds = (comp: CompiledCircuit, state: SimState) =>
        getInputPinValue(comp, state, 'led_q0', 'in') |
        (getInputPinValue(comp, state, 'led_q1', 'in') << 1) |
        (getInputPinValue(comp, state, 'led_q2', 'in') << 2) |
        (getInputPinValue(comp, state, 'led_q3', 'in') << 3);

      let { comp, state } = stepPhase(null, null, base);
      expect(readLeds(comp, state)).toBe(0);

      for (let k = 1; k <= 16; k++) {
        ({ comp, state } = stepPhase(comp, state, withParams(base, { clk1: { value: true } })));
        expect(readLeds(comp, state)).toBe(k % 16);
        ({ comp, state } = stepPhase(comp, state, withParams(base, { clk1: { value: false } })));
        expect(readLeds(comp, state)).toBe(k % 16);
      }
    });

    it('shift4 propagates SI=1 through Q0 -> Q1 -> Q2 -> Q3 and out', () => {
      const base = getExample('shift4')!.circuit;
      const readLeds = (comp: CompiledCircuit, state: SimState) => [
        getInputPinValue(comp, state, 'led_q0', 'in'),
        getInputPinValue(comp, state, 'led_q1', 'in'),
        getInputPinValue(comp, state, 'led_q2', 'in'),
        getInputPinValue(comp, state, 'led_q3', 'in'),
      ];

      let { comp, state } = stepPhase(null, null, base);
      expect(readLeds(comp, state)).toEqual([0, 0, 0, 0]);

      // Edge 1 with SI=1 -> [1, 0, 0, 0]
      ({ comp, state } = stepPhase(
        comp,
        state,
        withParams(base, { sw_si: { value: true }, clk1: { value: true } }),
      ));
      expect(readLeds(comp, state)).toEqual([1, 0, 0, 0]);

      const expectedAfter = [
        [0, 1, 0, 0],
        [0, 0, 1, 0],
        [0, 0, 0, 1],
        [0, 0, 0, 0],
      ];
      for (const exp of expectedAfter) {
        ({ comp, state } = stepPhase(
          comp,
          state,
          withParams(base, { sw_si: { value: false }, clk1: { value: false } }),
        ));
        ({ comp, state } = stepPhase(
          comp,
          state,
          withParams(base, { sw_si: { value: false }, clk1: { value: true } }),
        ));
        expect(readLeds(comp, state)).toEqual(exp);
      }
    });
  });
});
