import { describe, expect, it } from 'vitest';
import {
  getComponentDefinition,
  hasComponent,
  listComponentDefinitions,
  registerComponent,
  requireComponentDefinition,
} from '@/engine/registry';
import { andGate } from '@/engine/components/gates';
import { builtInComponents, chipPortDefinition } from '@/engine/components';

describe('component registry', () => {
  it('registers all 22 built-in types plus chipPort (23 total) in the specified order', () => {
    const builtInTypes = builtInComponents.map((def) => def.type);
    expect(builtInTypes).toEqual([
      'inputSwitch',
      'outputLed',
      'and',
      'or',
      'not',
      'nand',
      'nor',
      'xor',
      'xnor',
      'mux',
      'demux',
      'decoder',
      'priorityEncoder',
      'comparator',
      'clock',
      'dff',
      'srff',
      'jkff',
      'tff',
      'register',
      'shiftRegister',
      'counter',
    ]);

    const list = listComponentDefinitions();
    expect(list).toHaveLength(23);
    expect(list.map((def) => def.type)).toEqual([...builtInTypes, chipPortDefinition.type]);
  });

  it('retrieves definition with getComponentDefinition', () => {
    expect(hasComponent('and')).toBe(true);
    const def = getComponentDefinition('and');
    expect(def).toBeDefined();
    expect(def?.type).toBe('and');
    expect(def?.label).toBe('AND');
  });

  it('returns undefined for unknown component type in getComponentDefinition', () => {
    expect(hasComponent('unknown_gate')).toBe(false);
    expect(getComponentDefinition('unknown_gate')).toBeUndefined();
  });

  it('throws on unknown component in requireComponentDefinition', () => {
    expect(() => requireComponentDefinition('unknown_gate')).toThrow(
      'Unknown component type: unknown_gate',
    );
  });

  it('throws when registering a duplicate component type', () => {
    expect(() => registerComponent(andGate)).toThrow('Component type already registered: and');
  });

  it('filters definitions by category correctly', () => {
    const gateDefs = listComponentDefinitions('gate');
    expect(gateDefs).toHaveLength(7);
    for (const def of gateDefs) {
      expect(def.category).toBe('gate');
    }

    const ioDefs = listComponentDefinitions('io');
    expect(ioDefs).toHaveLength(2);
    for (const def of ioDefs) {
      expect(def.category).toBe('io');
    }

    const combDefs = listComponentDefinitions('combinational');
    expect(combDefs).toHaveLength(5);
    for (const def of combDefs) {
      expect(def.category).toBe('combinational');
    }

    const seqDefs = listComponentDefinitions('sequential');
    expect(seqDefs).toHaveLength(8);
    expect(seqDefs.map((d) => d.type)).toEqual([
      'clock',
      'dff',
      'srff',
      'jkff',
      'tff',
      'register',
      'shiftRegister',
      'counter',
    ]);
    for (const def of seqDefs) {
      expect(def.category).toBe('sequential');
    }

    const customDefs = listComponentDefinitions('custom');
    expect(customDefs).toHaveLength(1);
    expect(customDefs[0]?.type).toBe('chipPort');
  });

  it('ensures all registered type strings are unique', () => {
    const types = listComponentDefinitions().map((def) => def.type);
    const unique = new Set(types);
    expect(unique.size).toBe(types.length);
  });
});
