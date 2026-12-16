import { chipIdOf, getChipDefinition, isChipType, type ChipDefinition } from '@/engine';
import type { Circuit } from './types';

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') {
    return false;
  }

  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (!deepEqual(a[i], b[i])) return false;
    }
    return true;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA).filter((k) => objA[k] !== undefined);
  const keysB = Object.keys(objB).filter((k) => objB[k] !== undefined);
  if (keysA.length !== keysB.length) return false;

  for (const key of keysA) {
    if (!Object.prototype.hasOwnProperty.call(objB, key)) return false;
    if (!deepEqual(objA[key], objB[key])) return false;
  }
  return true;
}

export function areChipsEqual(a: ChipDefinition, b: ChipDefinition): boolean {
  return deepEqual(a, b);
}

export function collectUsedChips(
  circuit: Circuit,
  lookup: (id: string) => ChipDefinition | undefined = getChipDefinition,
): ChipDefinition[] {
  const visited = new Set<string>();
  const added = new Set<string>();
  const result: ChipDefinition[] = [];

  function visitChip(id: string): void {
    if (visited.has(id)) return;
    visited.add(id);

    const def = lookup(id);
    if (!def) return;

    for (const inner of def.components) {
      if (isChipType(inner.type)) {
        visitChip(chipIdOf(inner.type));
      }
    }

    if (!added.has(id)) {
      added.add(id);
      result.push(def);
    }
  }

  for (const component of circuit.components) {
    if (isChipType(component.type)) {
      visitChip(chipIdOf(component.type));
    }
  }

  return result;
}
