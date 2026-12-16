import { describe, expect, it } from 'vitest';
import { chipTypeOf, computeChipId, createChipDefinition, type ChipDefinition } from '@/engine';
import { comp, halfAdderSource, passthroughSource, w } from '@/engine/chips/chipTestUtils';
import { collectUsedChips } from './chipUsage';
import type { Circuit } from './types';

function makeUnregisteredChip(name: string, innerChipId?: string): ChipDefinition {
  if (!innerChipId) {
    const res = createChipDefinition(passthroughSource(), name);
    if (!res.ok) throw new Error(res.error);
    return res.chip;
  }
  const withoutId: Omit<ChipDefinition, 'id'> = {
    name,
    inputs: [{ pinId: 'i0', label: 'In', componentId: 'sw_in' }],
    outputs: [{ pinId: 'o0', label: 'Out', componentId: 'led_out' }],
    components: [
      comp('sw_in', 'inputSwitch', 0, 0, undefined, 'In'),
      comp('inner', chipTypeOf(innerChipId), 160, 0, {}),
      comp('led_out', 'outputLed', 320, 0, undefined, 'Out'),
    ],
    wires: [w('w1', 'sw_in.out', 'inner.i0'), w('w2', 'inner.o0', 'led_out.in')],
  };
  return { id: computeChipId(withoutId), ...withoutId };
}

describe('collectUsedChips', () => {
  it('finds a directly used chip via custom lookup', () => {
    const res = createChipDefinition(halfAdderSource(), 'HA Usage');
    if (!res.ok) throw new Error(res.error);
    const ha = res.chip;

    const lookup = (id: string) => (id === ha.id ? ha : undefined);
    const circuit: Circuit = {
      version: 1,
      name: 'Direct',
      components: [comp('u1', chipTypeOf(ha.id), 0, 0, {})],
      wires: [],
    };

    const used = collectUsedChips(circuit, lookup);
    expect(used).toHaveLength(1);
    expect(used[0]).toBe(ha);
  });

  it('orders nested dependencies before the chip that uses them', () => {
    const chipA = makeUnregisteredChip('Dep Child A');
    const chipB = makeUnregisteredChip('Dep Parent B', chipA.id);
    const map = new Map<string, ChipDefinition>([
      [chipA.id, chipA],
      [chipB.id, chipB],
    ]);

    const circuit: Circuit = {
      version: 1,
      name: 'Nested',
      components: [comp('b1', chipTypeOf(chipB.id), 0, 0, {})],
      wires: [],
    };

    const used = collectUsedChips(circuit, (id) => map.get(id));
    expect(used).toEqual([chipA, chipB]);
  });

  it('skips unknown chip ids and deduplicates repeated chip usage', () => {
    const chipA = makeUnregisteredChip('Repeat Chip');
    const circuit: Circuit = {
      version: 1,
      name: 'Repeat & Unknown',
      components: [
        comp('u1', chipTypeOf(chipA.id), 0, 0, {}),
        comp('missing', 'chip:unknown_999', 160, 0, {}),
        comp('u2', chipTypeOf(chipA.id), 320, 0, {}),
      ],
      wires: [],
    };

    const used = collectUsedChips(circuit, (id) => (id === chipA.id ? chipA : undefined));
    expect(used).toEqual([chipA]);
  });

  it('returns an empty array for a circuit without chips', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Plain',
      components: [comp('g1', 'and', 0, 0)],
      wires: [],
    };
    expect(collectUsedChips(circuit)).toEqual([]);
  });

  it('is cycle-safe if lookup returns a self-referencing chip', () => {
    const selfRefId = 'selfcycle00001';
    const cyclicChip: ChipDefinition = {
      id: selfRefId,
      name: 'Cyclic',
      inputs: [{ pinId: 'i0', label: 'In', componentId: 'sw' }],
      outputs: [{ pinId: 'o0', label: 'Out', componentId: 'led' }],
      components: [
        comp('sw', 'inputSwitch', 0, 0),
        comp('self', chipTypeOf(selfRefId), 100, 0),
        comp('led', 'outputLed', 200, 0),
      ],
      wires: [],
    };

    const circuit: Circuit = {
      version: 1,
      name: 'Cycle',
      components: [comp('c1', chipTypeOf(selfRefId), 0, 0, {})],
      wires: [],
    };

    const used = collectUsedChips(circuit, (id) => (id === selfRefId ? cyclicChip : undefined));
    expect(used).toEqual([cyclicChip]);
  });
});
