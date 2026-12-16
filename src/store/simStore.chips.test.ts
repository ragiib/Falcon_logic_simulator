import { beforeEach, describe, expect, it } from 'vitest';
import { createChipDefinition, registerChip } from '@/engine';
import { selectInputValue, selectPinValue, selectWireValue, useSimStore } from '@/store/simStore';
import { halfAdderSource, wrapChipCircuit } from '@/engine/chips/chipTestUtils';

describe('simStore with custom chips', () => {
  const haRes = createChipDefinition(halfAdderSource(), 'HalfAdder SimStore');
  if (!haRes.ok) throw new Error(haRes.error);
  const haChip = haRes.chip;
  registerChip(haChip);

  beforeEach(() => {
    useSimStore.setState({ mode: 'instant', running: false, clockRunning: false });
  });

  it('updates LED values, pin/input/wire selectors across all 4 input combinations', () => {
    const cases: [boolean, boolean, 0 | 1, 0 | 1][] = [
      [false, false, 0, 0],
      [false, true, 1, 0],
      [true, false, 1, 0],
      [true, true, 0, 1],
    ];

    for (const [aVal, bVal, expectedSum, expectedCarry] of cases) {
      const { circuit, ledIds, outWireIds } = wrapChipCircuit(haChip, 'ha1', [aVal, bVal]);
      useSimStore.getState().syncWithCircuit(circuit);

      const state = useSimStore.getState();
      expect(selectInputValue(ledIds[0]!, 'in')(state)).toBe(expectedSum);
      expect(selectInputValue(ledIds[1]!, 'in')(state)).toBe(expectedCarry);
      expect(selectInputValue('ha1', 'i0')(state)).toBe(aVal ? 1 : 0);
      expect(selectPinValue('ha1', 'o0')(state)).toBe(expectedSum);
      expect(selectWireValue(outWireIds[0]!)(state)).toBe(expectedSum);
    }
  });

  it('supports resetSimulation with a chip circuit', () => {
    const { circuit, ledIds } = wrapChipCircuit(haChip, 'ha1', [true, true]);
    useSimStore.getState().resetSimulation(circuit);

    const state = useSimStore.getState();
    expect(state.compiled?.issues).toEqual([]);
    expect(selectInputValue(ledIds[0]!, 'in')(state)).toBe(0);
    expect(selectInputValue(ledIds[1]!, 'in')(state)).toBe(1);
    expect(selectPinValue('ha1', 'o1')(state)).toBe(1);
  });
});
