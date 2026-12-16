import { describe, expect, it } from 'vitest';
import { compileCircuit, compileCircuitWithChips } from '@/engine';
import { examples } from '@/model';

describe('compileCircuitWithChips compatibility with examples', () => {
  it('matches compileCircuit output for every built-in example', () => {
    for (const ex of examples) {
      const plain = compileCircuit(ex.circuit);
      const withChips = compileCircuitWithChips(ex.circuit);

      expect(withChips.components.map((c) => [c.id, c.type])).toEqual(
        plain.components.map((c) => [c.id, c.type]),
      );
      expect(withChips.wires).toEqual(plain.wires);
      expect(Array.from(withChips.driverOfInput.entries())).toEqual(
        Array.from(plain.driverOfInput.entries()),
      );
      expect(withChips.issues).toEqual(plain.issues);
      expect(withChips.pinAliases ?? {}).toEqual({});
    }
  });
});
