import { describe, expect, it } from 'vitest';
import { createChipDefinition, generateTruthTable, registerChip, type ChipSource } from '@/engine';
import { dffSource, halfAdderSource, srLatchSource, wrapChipCircuit } from './chipTestUtils';

function buildAndRegister(source: ChipSource, name: string) {
  const res = createChipDefinition(source, name);
  if (!res.ok) throw new Error(res.error);
  const reg = registerChip(res.chip);
  if (!reg.ok) throw new Error(reg.error);
  return res.chip;
}

describe('generateTruthTable with custom chips', () => {
  it('generates a truth table for a circuit containing a half-adder chip', () => {
    const ha = buildAndRegister(halfAdderSource(), 'HalfAdder TT');
    const { circuit } = wrapChipCircuit(ha, 'ha1');

    const res = generateTruthTable(circuit);
    expect(res.ok).toBe(true);
    if (!res.ok) return;

    expect(res.inputs.map((i) => i.name)).toEqual(['A', 'B']);
    expect(res.outputs.map((o) => o.name)).toEqual(['Sum', 'Carry']);
    expect(res.rows).toEqual([
      { inputs: [0, 0], outputs: [0, 0] },
      { inputs: [0, 1], outputs: [1, 0] },
      { inputs: [1, 0], outputs: [1, 0] },
      { inputs: [1, 1], outputs: [0, 1] },
    ]);
  });

  it('rejects a circuit containing a DFF chip as notCombinational', () => {
    const dffChip = buildAndRegister(dffSource(), 'DFF TT');
    const { circuit } = wrapChipCircuit(dffChip, 'd1');

    const res = generateTruthTable(circuit);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe('notCombinational');
    }
  });

  it('rejects a circuit containing an SR-latch chip as notCombinational', () => {
    const srChip = buildAndRegister(srLatchSource(), 'SR Latch TT');
    const { circuit } = wrapChipCircuit(srChip, 'sr1');

    const res = generateTruthTable(circuit);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.reason).toBe('notCombinational');
    }
  });
});
