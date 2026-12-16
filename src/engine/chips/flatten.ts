import type { CircuitIssue, SimCircuit, SimComponent, SimPinRef, SimWire } from '../simTypes';
import { pinKey } from '../simulator';
import { chipIdOf, getChipDefinition, isChipType } from './chipRegistry';
import type { ChipDefinition } from './types';

export interface FlattenOptions {
  maxDepth?: number;
  maxComponents?: number;
}

export interface FlattenResult {
  circuit: SimCircuit;
  pinAliases: Record<string, string>;
  issues: CircuitIssue[];
}

export function flattenCircuit(circuit: SimCircuit, options?: FlattenOptions): FlattenResult {
  const maxDepth = options?.maxDepth ?? 8;
  const maxComponents = options?.maxComponents ?? 20000;

  const emittedComponents: SimComponent[] = [];
  const emittedWires: SimWire[] = [];
  const pinAliases: Record<string, string> = {};
  const issues: CircuitIssue[] = [];

  function emit(
    components: readonly SimComponent[],
    wires: readonly SimWire[],
    prefix: string,
    depth: number,
    portComponentIds?: ReadonlySet<string>,
  ): void {
    // Count components that are definitely non-expandable at this level so limits account for them.
    let definiteNormalCount = 0;
    const candidateDefs = new Map<string, ChipDefinition>();
    for (const c of components) {
      if (isChipType(c.type)) {
        const def = getChipDefinition(chipIdOf(c.type));
        if (def) {
          candidateDefs.set(c.id, def);
          continue;
        }
      }
      definiteNormalCount++;
    }

    let projectedCount = emittedComponents.length + definiteNormalCount;
    const normalComponents: SimComponent[] = [];
    const expandableInstances: { instance: SimComponent; def: ChipDefinition }[] = [];
    const expandableById = new Map<string, ChipDefinition>();

    for (const c of components) {
      const def = candidateDefs.get(c.id);
      if (!def) {
        normalComponents.push(c);
        continue;
      }

      if (depth < maxDepth && projectedCount + def.components.length <= maxComponents) {
        projectedCount += def.components.length;
        expandableInstances.push({ instance: c, def });
        expandableById.set(c.id, def);
      } else {
        projectedCount += 1;
        issues.push({
          kind: 'chipLimit',
          message: `Chip "${def.name}" was not expanded: nesting is too deep or the circuit is too large.`,
          componentId: prefix + c.id,
        });
        normalComponents.push(c);
      }
    }

    for (const c of normalComponents) {
      if (prefix.length > 0 && portComponentIds?.has(c.id)) {
        emittedComponents.push({
          id: prefix + c.id,
          type: 'chipPort',
          params: {},
        });
      } else {
        emittedComponents.push({
          id: prefix + c.id,
          type: c.type,
          params: { ...c.params },
        });
      }
    }

    if (prefix.length === 0) {
      for (const { instance, def } of expandableInstances) {
        for (const p of def.inputs) {
          pinAliases[pinKey(instance.id, p.pinId)] = pinKey(
            `${instance.id}/${p.componentId}`,
            'in',
          );
        }
        for (const p of def.outputs) {
          pinAliases[pinKey(instance.id, p.pinId)] = pinKey(
            `${instance.id}/${p.componentId}`,
            'out',
          );
        }
      }
    }

    const remapEndpoint = (
      ref: SimPinRef,
      direction: 'from' | 'to',
      fullWireId: string,
    ): SimPinRef | null => {
      const def = expandableById.get(ref.componentId);
      if (!def) {
        return { componentId: prefix + ref.componentId, pinId: ref.pinId };
      }
      if (direction === 'to') {
        const port = def.inputs.find((p) => p.pinId === ref.pinId);
        if (!port) {
          issues.push({
            kind: 'invalidWire',
            message: `Wire ${fullWireId} uses a chip pin that does not exist: ${ref.pinId}`,
            wireId: fullWireId,
            componentId: prefix + ref.componentId,
          });
          return null;
        }
        return {
          componentId: `${prefix}${ref.componentId}/${port.componentId}`,
          pinId: 'in',
        };
      }
      const port = def.outputs.find((p) => p.pinId === ref.pinId);
      if (!port) {
        issues.push({
          kind: 'invalidWire',
          message: `Wire ${fullWireId} uses a chip pin that does not exist: ${ref.pinId}`,
          wireId: fullWireId,
          componentId: prefix + ref.componentId,
        });
        return null;
      }
      return {
        componentId: `${prefix}${ref.componentId}/${port.componentId}`,
        pinId: 'out',
      };
    };

    for (const wire of wires) {
      const fullWireId = prefix + wire.id;
      const from = remapEndpoint(wire.from, 'from', fullWireId);
      if (!from) continue;
      const to = remapEndpoint(wire.to, 'to', fullWireId);
      if (!to) continue;
      emittedWires.push({ id: fullWireId, from, to });
    }

    for (const { instance, def } of expandableInstances) {
      const childPortIds = new Set<string>([
        ...def.inputs.map((p) => p.componentId),
        ...def.outputs.map((p) => p.componentId),
      ]);
      emit(def.components, def.wires, `${prefix}${instance.id}/`, depth + 1, childPortIds);
    }
  }

  emit(circuit.components, circuit.wires, '', 0);

  return {
    circuit: {
      components: emittedComponents,
      wires: emittedWires,
    },
    pinAliases,
    issues,
  };
}
