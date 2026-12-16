import { describe, expect, it } from 'vitest';
import {
  chipTypeOf,
  compileCircuitWithChips,
  computeChipId,
  createChipDefinition,
  createInitialState,
  getInputPinValue,
  settle,
  type ChipDefinition,
} from '@/engine';
import {
  comp,
  halfAdderSource,
  passthroughSource,
  w,
  wrapChipCircuit,
} from '@/engine/chips/chipTestUtils';
import { examples } from './examples';
import { deserializeCircuit, serializeCircuit } from './serialize';
import type { Circuit } from './types';

function makeCustomChip(name: string): ChipDefinition {
  const res = createChipDefinition(halfAdderSource(), name);
  if (!res.ok) throw new Error(res.error);
  return res.chip;
}

describe('serializeCircuit and deserializeCircuit with chips', () => {
  it('round-trips a circuit with multiple instances of the same chip and deduplicates chips', () => {
    const haChip = makeCustomChip('Serialize HA Dedupe');
    const circuit: Circuit = {
      version: 1,
      name: 'Two Half Adders',
      components: [
        comp('sw_a', 'inputSwitch', 0, 0, { value: true }, 'A'),
        comp('sw_b', 'inputSwitch', 0, 64, { value: false }, 'B'),
        comp('ha1', chipTypeOf(haChip.id), 160, 0, {}),
        comp('ha2', chipTypeOf(haChip.id), 160, 128, {}),
        comp('led1', 'outputLed', 320, 0, {}, 'Sum'),
      ],
      wires: [
        w('w1', 'sw_a.out', 'ha1.i0'),
        w('w2', 'sw_b.out', 'ha1.i1'),
        w('w3', 'ha1.o0', 'led1.in'),
      ],
      chips: [haChip],
    };

    const text = serializeCircuit(circuit);
    const parsedJson = JSON.parse(text) as { chips?: ChipDefinition[] };
    expect(parsedJson.chips).toHaveLength(1);
    expect(parsedJson.chips?.[0]?.id).toBe(haChip.id);

    const des = deserializeCircuit(text);
    expect(des.ok).toBe(true);
    if (!des.ok) return;
    expect(des.warnings).toEqual([]);
    expect(des.circuit).toEqual(circuit);
  });

  it('omits unused chips listed on circuit.chips during serialization', () => {
    const usedChip = makeCustomChip('Used Chip Only');
    const unusedRes = createChipDefinition(passthroughSource(), 'Unused Extra Chip');
    if (!unusedRes.ok) throw new Error(unusedRes.error);

    const circuit: Circuit = {
      version: 1,
      name: 'Filter Unused',
      components: [comp('u1', chipTypeOf(usedChip.id), 0, 0, {})],
      wires: [],
      chips: [unusedRes.chip, usedChip],
    };

    const parsedJson = JSON.parse(serializeCircuit(circuit)) as { chips?: ChipDefinition[] };
    expect(parsedJson.chips).toEqual([usedChip]);
  });

  it('serializes chip-free circuits identically to the legacy format with no chips key', () => {
    const tiny: Circuit = {
      version: 1,
      name: 'Tiny',
      components: [
        { id: 'sw1', type: 'inputSwitch', position: { x: 0, y: 0 }, params: { value: false } },
        { id: 'led1', type: 'outputLed', position: { x: 160, y: 0 }, params: {} },
      ],
      wires: [
        {
          id: 'w1',
          from: { componentId: 'sw1', pinId: 'out' },
          to: { componentId: 'led1', pinId: 'in' },
        },
      ],
    };

    const expectedLiteral = JSON.stringify(
      {
        app: 'logic-simulator',
        version: 1,
        name: 'Tiny',
        components: [
          { id: 'sw1', type: 'inputSwitch', position: { x: 0, y: 0 }, params: { value: false } },
          { id: 'led1', type: 'outputLed', position: { x: 160, y: 0 }, params: {} },
        ],
        wires: [
          {
            id: 'w1',
            from: { componentId: 'sw1', pinId: 'out' },
            to: { componentId: 'led1', pinId: 'in' },
          },
        ],
      },
      null,
      2,
    );

    const out = serializeCircuit(tiny);
    expect(out).toBe(expectedLiteral);
    expect(out).not.toContain('"chips"');
  });

  it('round-trips every example circuit with zero warnings', () => {
    for (const ex of examples) {
      const text = serializeCircuit(ex.circuit);
      const des = deserializeCircuit(text);
      expect(des.ok).toBe(true);
      if (!des.ok) continue;
      expect(des.warnings).toEqual([]);
      expect(des.circuit).toEqual(ex.circuit);
    }
  });

  it('drops tampered chip entries and dependent instances with warnings while returning ok: true', () => {
    const created = createChipDefinition(passthroughSource(), 'Original Untampered');
    if (!created.ok) throw new Error(created.error);
    const tamperedChip: ChipDefinition = { ...created.chip, name: 'Tampered Name' };

    const raw = JSON.stringify({
      app: 'logic-simulator',
      version: 1,
      name: 'Tampered File',
      components: [
        comp('sw', 'inputSwitch', 0, 0, { value: false }),
        comp('bad_chip', chipTypeOf(tamperedChip.id), 160, 0, {}),
        comp('led', 'outputLed', 320, 0, {}),
      ],
      wires: [w('w1', 'sw.out', 'bad_chip.i0'), w('w2', 'bad_chip.o0', 'led.in')],
      chips: [tamperedChip],
    });

    const des = deserializeCircuit(raw);
    expect(des.ok).toBe(true);
    if (!des.ok) return;

    expect(des.warnings.some((msg) => msg.includes('invalid and was skipped'))).toBe(true);
    expect(des.warnings.some((msg) => msg.includes('Removed component bad_chip'))).toBe(true);
    expect(des.circuit.components.map((c) => c.id)).toEqual(['sw', 'led']);
    expect(des.circuit.wires).toEqual([]);
    expect(des.circuit.chips).toBeUndefined();
  });

  it('drops components referencing an unregistered missing chip id with a warning', () => {
    const raw = JSON.stringify({
      app: 'logic-simulator',
      version: 1,
      name: 'Missing Chip Ref',
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        comp('u1', 'chip:unknownid_xyz', 160, 0, {}),
        comp('led', 'outputLed', 320, 0),
      ],
      wires: [w('w1', 'sw.out', 'u1.i0'), w('w2', 'u1.o0', 'led.in')],
    });

    const des = deserializeCircuit(raw);
    expect(des.ok).toBe(true);
    if (!des.ok) return;
    expect(des.warnings).toContain('Removed component u1: its chip is missing or invalid');
    expect(des.circuit.components.map((c) => c.id)).toEqual(['sw', 'led']);
    expect(des.circuit.wires).toEqual([]);
  });

  it('still fails with Unknown component type for non-chip unknown types', () => {
    const raw = JSON.stringify({
      version: 1,
      name: 'Bad Builtin',
      components: [comp('u1', 'nonexistentWidget', 0, 0)],
      wires: [],
    });

    const des = deserializeCircuit(raw);
    expect(des).toEqual({ ok: false, error: 'Unknown component type: nonexistentWidget' });
  });

  it('loads nested chips listed in reversed dependency order', () => {
    const childRes = createChipDefinition(passthroughSource(), 'Reverse Order Child');
    if (!childRes.ok) throw new Error(childRes.error);
    const child = childRes.chip;

    const parentWithoutId: Omit<ChipDefinition, 'id'> = {
      name: 'Reverse Order Parent',
      inputs: [{ pinId: 'i0', label: 'In', componentId: 'sw_p' }],
      outputs: [{ pinId: 'o0', label: 'Out', componentId: 'led_p' }],
      components: [
        comp('sw_p', 'inputSwitch', 0, 0, undefined, 'In'),
        comp('c_inst', chipTypeOf(child.id), 160, 0, {}),
        comp('led_p', 'outputLed', 320, 0, undefined, 'Out'),
      ],
      wires: [w('pw1', 'sw_p.out', 'c_inst.i0'), w('pw2', 'c_inst.o0', 'led_p.in')],
    };
    const parent: ChipDefinition = { id: computeChipId(parentWithoutId), ...parentWithoutId };

    const raw = JSON.stringify({
      version: 1,
      name: 'Reversed Deps',
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        comp('p1', chipTypeOf(parent.id), 160, 0, {}),
        comp('led', 'outputLed', 320, 0),
      ],
      wires: [w('w1', 'sw.out', 'p1.i0'), w('w2', 'p1.o0', 'led.in')],
      chips: [parent, child],
    });

    const des = deserializeCircuit(raw);
    expect(des.ok).toBe(true);
    if (!des.ok) return;
    expect(des.warnings).toEqual([]);
    expect(des.circuit.chips).toEqual([child, parent]);
  });

  it('rejects files with 201 chips via schema validation', () => {
    const baseChip = makeCustomChip('Too Many Chips Base');
    const raw = JSON.stringify({
      version: 1,
      name: '201 Chips',
      components: [],
      wires: [],
      chips: Array.from({ length: 201 }, (_, idx) => ({ ...baseChip, name: `Chip ${idx}` })),
    });

    const des = deserializeCircuit(raw);
    expect(des.ok).toBe(false);
    if (!des.ok) {
      expect(des.error).toContain('chips');
    }
  });

  it('handles 200 seeded random mutations without throwing', () => {
    const haChip = makeCustomChip('Fuzz HA Chip');
    const wrapped = wrapChipCircuit(haChip, 'ha1', [true, false]);
    const circuitWithChips: Circuit = { ...wrapped.circuit, chips: [haChip] };
    const baseText = serializeCircuit(circuitWithChips);

    let seed = 421337;
    const nextRand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 200; i++) {
      const obj = JSON.parse(baseText) as Record<string, unknown>;
      const mode = Math.floor(nextRand() * 6);
      if (mode === 0 && Array.isArray(obj.chips) && obj.chips[0]) {
        const chip = obj.chips[0] as Record<string, unknown>;
        chip.name = `Mutated_${i}`;
      } else if (mode === 1 && Array.isArray(obj.components)) {
        obj.components.pop();
      } else if (mode === 2 && Array.isArray(obj.wires) && obj.wires[0]) {
        const wire = obj.wires[0] as Record<string, unknown>;
        wire.to = { componentId: 'missing_comp', pinId: 'in' };
      } else if (mode === 3) {
        delete obj.chips;
      } else if (mode === 4) {
        obj.name = nextRand() > 0.5 ? '' : 12345;
      } else {
        const cut = Math.max(1, Math.floor(nextRand() * baseText.length));
        const resCut = deserializeCircuit(baseText.slice(0, cut));
        expect(resCut.ok || resCut.error.length > 0).toBe(true);
        continue;
      }

      const res = deserializeCircuit(JSON.stringify(obj));
      if (res.ok) {
        const ids = new Set(res.circuit.components.map((c) => c.id));
        for (const wire of res.circuit.wires) {
          expect(ids.has(wire.from.componentId)).toBe(true);
          expect(ids.has(wire.to.componentId)).toBe(true);
        }
      } else {
        expect(res.error.length).toBeGreaterThan(0);
      }
    }
  });

  it('simulates a loaded half-adder chip circuit correctly for all 4 inputs', () => {
    const haChip = makeCustomChip('Sim After Load HA');
    const cases: [boolean, boolean, number, number][] = [
      [false, false, 0, 0],
      [false, true, 1, 0],
      [true, false, 1, 0],
      [true, true, 0, 1],
    ];

    for (const [aVal, bVal, expectedSum, expectedCarry] of cases) {
      const wrapped = wrapChipCircuit(haChip, 'ha1', [aVal, bVal]);
      const text = serializeCircuit({ ...wrapped.circuit, chips: [haChip] });
      const des = deserializeCircuit(text);
      expect(des.ok).toBe(true);
      if (!des.ok) continue;

      const compiled = compileCircuitWithChips(des.circuit);
      expect(compiled.issues).toEqual([]);
      const res = settle(compiled, createInitialState(compiled));
      expect(res.status).toBe('stable');
      expect(getInputPinValue(compiled, res.state, wrapped.ledIds[0]!, 'in')).toBe(expectedSum);
      expect(getInputPinValue(compiled, res.state, wrapped.ledIds[1]!, 'in')).toBe(expectedCarry);
    }
  });
});
