import type { CompiledCircuit, SimCircuit } from '../simTypes';
import { compileCircuit } from '../simulator';
import { flattenCircuit } from './flatten';

export function compileCircuitWithChips(circuit: SimCircuit): CompiledCircuit {
  const flat = flattenCircuit(circuit);
  const compiled = compileCircuit(flat.circuit);
  return {
    ...compiled,
    issues: [...flat.issues, ...compiled.issues],
    pinAliases: flat.pinAliases,
  };
}
