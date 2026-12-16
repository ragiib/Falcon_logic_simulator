import { describe, expect, it } from 'vitest';
import {
  chipIdOf,
  chipTypeOf,
  computeChipId,
  createChipDefinition,
  getChipDefinition,
  isChipType,
  listChipDefinitions,
  registerChip,
  registerChips,
  type ChipDefinition,
} from '@/engine/chips';
import { getComponentDefinition, hasComponent } from '@/engine/registry';
import { builtInComponents, chipPortDefinition } from '@/engine/components';
import { comp, halfAdderSource, passthroughSource, w } from './chipTestUtils';

describe('chipRegistry and chipPort', () => {
  it('verifies chipPort definition properties and category', () => {
    expect(chipPortDefinition.type).toBe('chipPort');
    expect(chipPortDefinition.category).toBe('custom');
    expect(builtInComponents.some((d) => d.type === 'chipPort')).toBe(false);

    expect(chipPortDefinition.getPins({})).toEqual([
      { id: 'in', label: 'In', direction: 'input' },
      { id: 'out', label: 'Out', direction: 'output' },
    ]);

    expect(chipPortDefinition.evaluate({ inputs: { in: 1 }, state: null, params: {} })).toEqual({
      outputs: { out: 1 },
      nextState: null,
    });
    expect(chipPortDefinition.evaluate({ inputs: {}, state: null, params: {} })).toEqual({
      outputs: { out: 0 },
      nextState: null,
    });
  });

  it('round-trips chipTypeOf, isChipType, and chipIdOf', () => {
    const id = '0123456789abcd';
    const type = chipTypeOf(id);
    expect(type).toBe('chip:0123456789abcd');
    expect(isChipType(type)).toBe(true);
    expect(isChipType('and')).toBe(false);
    expect(chipIdOf(type)).toBe(id);
  });

  it('registers chips, populates component registry, and is idempotent', () => {
    const created = createChipDefinition(halfAdderSource(), 'Half Adder RegTest');
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    const chip = created.chip;

    expect(registerChip(chip)).toEqual({ ok: true });
    expect(registerChip(chip)).toEqual({ ok: true });
    expect(getChipDefinition(chip.id)).toEqual(chip);
    expect(listChipDefinitions().some((c) => c.id === chip.id)).toBe(true);

    const compType = chipTypeOf(chip.id);
    expect(hasComponent(compType)).toBe(true);
    const compDef = getComponentDefinition(compType);
    expect(compDef).toBeDefined();
    expect(compDef?.category).toBe('custom');
    expect(compDef?.label).toBe('Half Adder RegTest');
    expect(compDef?.getPins({})).toEqual([
      { id: 'i0', label: 'A', direction: 'input' },
      { id: 'i1', label: 'B', direction: 'input' },
      { id: 'o0', label: 'Sum', direction: 'output' },
      { id: 'o1', label: 'Carry', direction: 'output' },
    ]);
  });

  it('rejects a tampered chip definition without registering it', () => {
    const created = createChipDefinition(passthroughSource(), 'Valid Pass');
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const tampered = { ...created.chip, name: 'Tampered Pass' };
    const res = registerChip(tampered);
    expect(res.ok).toBe(false);
    expect(hasComponent(chipTypeOf(tampered.id))).toBe(false);
  });

  it('registers nested chips regardless of dependency order via registerChips', () => {
    const uniqueChildRes = createChipDefinition(
      {
        components: [
          comp('sw_u', 'inputSwitch', 0, 0, undefined, 'InU'),
          comp('not_u', 'not', 120, 0),
          comp('led_u', 'outputLed', 240, 0, undefined, 'OutU'),
        ],
        wires: [w('wu1', 'sw_u.out', 'not_u.in0'), w('wu2', 'not_u.out', 'led_u.in')],
      },
      'Unique Child Not',
    );
    expect(uniqueChildRes.ok).toBe(true);
    if (!uniqueChildRes.ok) return;
    const uniqueChild = uniqueChildRes.chip;
    expect(getChipDefinition(uniqueChild.id)).toBeUndefined();

    // Build parent ChipDefinition referencing uniqueChild BEFORE uniqueChild is registered
    const parentWithoutId: Omit<ChipDefinition, 'id'> = {
      name: 'Parent Over Child',
      inputs: [{ pinId: 'i0', label: 'In', componentId: 'sw_p' }],
      outputs: [{ pinId: 'o0', label: 'Out', componentId: 'led_p' }],
      components: [
        comp('sw_p', 'inputSwitch', 0, 0, undefined, 'In'),
        comp('u_child', chipTypeOf(uniqueChild.id), 160, 0, {}),
        comp('led_p', 'outputLed', 320, 0, undefined, 'Out'),
      ],
      wires: [w('wp1', 'sw_p.out', 'u_child.i0'), w('wp2', 'u_child.o0', 'led_p.in')],
    };
    const parent: ChipDefinition = {
      id: computeChipId(parentWithoutId),
      ...parentWithoutId,
    };

    // Pass parent before child (reversed dependency order)
    const regRes = registerChips([parent, uniqueChild]);
    expect(regRes).toEqual({ ok: true });
    expect(getChipDefinition(uniqueChild.id)).toEqual(uniqueChild);
    expect(getChipDefinition(parent.id)).toEqual(parent);
    expect(hasComponent(chipTypeOf(parent.id))).toBe(true);
  });
});
