import type { SimWire } from '../simTypes';
import { hasComponent } from '../registry';
import { compileCircuit } from '../simulator';
import { hashString } from './hash';
import {
  MAX_CHIP_NAME_LENGTH,
  MAX_CHIP_PORTS,
  type ChipDefinition,
  type ChipInnerComponent,
  type ChipPort,
  type ChipSource,
} from './types';

export type ChipResult = { ok: true; chip: ChipDefinition } | { ok: false; error: string };

const MAX_VERIFY_COMPONENTS = 2000;
const MAX_VERIFY_WIRES = 5000;

function sortPortComponents(
  components: readonly ChipInnerComponent[],
  targetType: 'inputSwitch' | 'outputLed',
): ChipInnerComponent[] {
  const indexed = components
    .map((component, index) => ({ component, index }))
    .filter((entry) => entry.component.type === targetType);

  indexed.sort((a, b) => {
    const dy = a.component.position.y - b.component.position.y;
    if (dy !== 0) return dy;
    const dx = a.component.position.x - b.component.position.x;
    if (dx !== 0) return dx;
    return a.index - b.index;
  });

  return indexed.map((entry) => entry.component);
}

function buildPorts(
  sorted: readonly ChipInnerComponent[],
  pinPrefix: 'i' | 'o',
  labelPrefix: 'IN' | 'OUT',
): ChipPort[] {
  const used = new Set<string>();
  const ports: ChipPort[] = [];

  for (let idx = 0; idx < sorted.length; idx++) {
    const comp = sorted[idx]!;
    const trimmed = comp.label?.trim() ?? '';
    const base =
      trimmed.length > 0 ? trimmed.slice(0, MAX_CHIP_NAME_LENGTH) : `${labelPrefix}${idx + 1}`;

    let label = base;
    if (used.has(label)) {
      let suffix = 2;
      while (used.has(`${base} (${suffix})`)) {
        suffix++;
      }
      label = `${base} (${suffix})`;
    }
    used.add(label);

    ports.push({
      pinId: `${pinPrefix}${idx}`,
      label,
      componentId: comp.id,
    });
  }

  return ports;
}

export function computeChipId(def: Omit<ChipDefinition, 'id'>): string {
  const canonical = {
    name: def.name,
    inputs: def.inputs.map((p) => [p.pinId, p.label, p.componentId]),
    outputs: def.outputs.map((p) => [p.pinId, p.label, p.componentId]),
    components: def.components.map((c) => {
      const sortedParams = Object.keys(c.params)
        .sort()
        .map((k) => [k, c.params[k]]);
      return [c.id, c.type, c.position.x, c.position.y, sortedParams, c.label ?? ''];
    }),
    wires: def.wires.map((w) => [
      w.id,
      w.from.componentId,
      w.from.pinId,
      w.to.componentId,
      w.to.pinId,
    ]),
  };
  return hashString(JSON.stringify(canonical));
}

export function createChipDefinition(source: ChipSource, name: string): ChipResult {
  const trimmedName = name.trim();
  if (trimmedName.length === 0) {
    return { ok: false, error: 'Give the chip a name.' };
  }
  if (trimmedName.length > MAX_CHIP_NAME_LENGTH) {
    return { ok: false, error: `Chip names can be at most ${MAX_CHIP_NAME_LENGTH} characters.` };
  }

  for (const c of source.components) {
    if (c.type === 'clock') {
      return {
        ok: false,
        error: 'Chips cannot contain a Clock. Use an Input Switch pin to bring a clock in.',
      };
    }
    if (c.type === 'chipPort') {
      return { ok: false, error: 'chipPort is internal and cannot be used inside a chip.' };
    }
  }

  for (const c of source.components) {
    if (!hasComponent(c.type)) {
      return { ok: false, error: `Unknown component type: ${c.type}` };
    }
  }

  const compiled = compileCircuit({
    components: source.components.map((c) => ({ id: c.id, type: c.type, params: c.params })),
    wires: source.wires,
  });
  if (compiled.issues.length > 0) {
    const firstMsg = compiled.issues[0]?.message ?? 'Invalid circuit.';
    return { ok: false, error: `Fix the circuit issues first: ${firstMsg}` };
  }

  const sortedInputs = sortPortComponents(source.components, 'inputSwitch');
  const sortedOutputs = sortPortComponents(source.components, 'outputLed');

  if (sortedInputs.length === 0) {
    return { ok: false, error: 'A chip needs at least one Input Switch (its input pins).' };
  }
  if (sortedOutputs.length === 0) {
    return { ok: false, error: 'A chip needs at least one Output LED (its output pins).' };
  }
  if (sortedInputs.length > MAX_CHIP_PORTS || sortedOutputs.length > MAX_CHIP_PORTS) {
    return {
      ok: false,
      error: `A chip can have at most ${MAX_CHIP_PORTS} input pins and ${MAX_CHIP_PORTS} output pins.`,
    };
  }

  const inputs = buildPorts(sortedInputs, 'i', 'IN');
  const outputs = buildPorts(sortedOutputs, 'o', 'OUT');

  const components: ChipInnerComponent[] = source.components.map((c) => {
    const copy: ChipInnerComponent = {
      id: c.id,
      type: c.type,
      position: { x: c.position.x, y: c.position.y },
      params: c.type === 'inputSwitch' ? { ...c.params, value: false } : { ...c.params },
    };
    if (c.label !== undefined) {
      copy.label = c.label;
    }
    return copy;
  });

  const wires: SimWire[] = source.wires.map((w) => ({
    id: w.id,
    from: { componentId: w.from.componentId, pinId: w.from.pinId },
    to: { componentId: w.to.componentId, pinId: w.to.pinId },
  }));

  const withoutId: Omit<ChipDefinition, 'id'> = {
    name: trimmedName,
    inputs,
    outputs,
    components,
    wires,
  };
  const id = computeChipId(withoutId);

  return {
    ok: true,
    chip: { id, ...withoutId },
  };
}

export function verifyChipDefinition(
  def: ChipDefinition,
): { ok: true } | { ok: false; error: string } {
  const trimmedName = def.name.trim();
  if (trimmedName.length === 0 || trimmedName.length > MAX_CHIP_NAME_LENGTH) {
    return {
      ok: false,
      error: `Chip name must be between 1 and ${MAX_CHIP_NAME_LENGTH} characters.`,
    };
  }

  if (def.components.length > MAX_VERIFY_COMPONENTS) {
    return {
      ok: false,
      error: `Chip exceeds maximum component count (${MAX_VERIFY_COMPONENTS}).`,
    };
  }
  if (def.wires.length > MAX_VERIFY_WIRES) {
    return {
      ok: false,
      error: `Chip exceeds maximum wire count (${MAX_VERIFY_WIRES}).`,
    };
  }

  if (
    def.inputs.length === 0 ||
    def.outputs.length === 0 ||
    def.inputs.length > MAX_CHIP_PORTS ||
    def.outputs.length > MAX_CHIP_PORTS
  ) {
    return { ok: false, error: 'Chip has invalid input or output port count.' };
  }

  const seenPinIds = new Set<string>();
  for (let i = 0; i < def.inputs.length; i++) {
    const port = def.inputs[i]!;
    if (seenPinIds.has(port.pinId) || port.pinId !== `i${i}`) {
      return { ok: false, error: `Invalid input port pinId: ${port.pinId}` };
    }
    seenPinIds.add(port.pinId);
  }
  for (let i = 0; i < def.outputs.length; i++) {
    const port = def.outputs[i]!;
    if (seenPinIds.has(port.pinId) || port.pinId !== `o${i}`) {
      return { ok: false, error: `Invalid output port pinId: ${port.pinId}` };
    }
    seenPinIds.add(port.pinId);
  }

  const compMap = new Map<string, ChipInnerComponent>();
  for (const c of def.components) {
    if (compMap.has(c.id)) {
      return { ok: false, error: `Duplicate inner component id: ${c.id}` };
    }
    if (c.type === 'clock' || c.type === 'chipPort') {
      return { ok: false, error: `Disallowed inner component type: ${c.type}` };
    }
    if (!hasComponent(c.type)) {
      return { ok: false, error: `Unknown inner component type: ${c.type}` };
    }
    compMap.set(c.id, c);
  }

  const seenPortComps = new Set<string>();
  for (const port of def.inputs) {
    if (seenPortComps.has(port.componentId)) {
      return { ok: false, error: `Duplicate port componentId: ${port.componentId}` };
    }
    const comp = compMap.get(port.componentId);
    if (!comp || comp.type !== 'inputSwitch') {
      return { ok: false, error: `Invalid input port component: ${port.componentId}` };
    }
    seenPortComps.add(port.componentId);
  }
  for (const port of def.outputs) {
    if (seenPortComps.has(port.componentId)) {
      return { ok: false, error: `Duplicate port componentId: ${port.componentId}` };
    }
    const comp = compMap.get(port.componentId);
    if (!comp || comp.type !== 'outputLed') {
      return { ok: false, error: `Invalid output port component: ${port.componentId}` };
    }
    seenPortComps.add(port.componentId);
  }

  for (const wire of def.wires) {
    if (!compMap.has(wire.from.componentId) || !compMap.has(wire.to.componentId)) {
      return { ok: false, error: `Wire ${wire.id} references missing component.` };
    }
  }

  const { id, ...rest } = def;
  if (computeChipId(rest) !== id) {
    return { ok: false, error: 'Chip id does not match its contents.' };
  }

  return { ok: true };
}
