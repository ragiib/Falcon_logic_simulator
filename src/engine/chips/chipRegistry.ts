import type { PinDefinition, Signal } from '../types';
import { registerComponent } from '../registry';
import { verifyChipDefinition } from './definition';
import { CHIP_TYPE_PREFIX, type ChipDefinition } from './types';

const chipRegistry = new Map<string, ChipDefinition>();

export function chipTypeOf(id: string): string {
  return `${CHIP_TYPE_PREFIX}${id}`;
}

export function isChipType(type: string): boolean {
  return type.startsWith(CHIP_TYPE_PREFIX);
}

export function chipIdOf(type: string): string {
  return type.slice(CHIP_TYPE_PREFIX.length);
}

export function registerChip(def: ChipDefinition): { ok: true } | { ok: false; error: string } {
  if (chipRegistry.has(def.id)) {
    return { ok: true };
  }

  const verification = verifyChipDefinition(def);
  if (!verification.ok) {
    return verification;
  }

  chipRegistry.set(def.id, def);

  const pins: PinDefinition[] = [
    ...def.inputs.map((p) => ({
      id: p.pinId,
      label: p.label,
      direction: 'input' as const,
    })),
    ...def.outputs.map((p) => ({
      id: p.pinId,
      label: p.label,
      direction: 'output' as const,
    })),
  ];

  registerComponent({
    type: chipTypeOf(def.id),
    label: def.name,
    category: 'custom',
    params: [],
    getPins: () => pins,
    initState: () => null,
    evaluate: () => {
      // Never used in practice because circuits are flattened before simulation.
      const outputs: Record<string, Signal> = {};
      for (const p of def.outputs) {
        outputs[p.pinId] = 0;
      }
      return { outputs, nextState: null };
    },
  });

  return { ok: true };
}

export function registerChips(
  defs: readonly ChipDefinition[],
): { ok: true } | { ok: false; error: string } {
  let remaining = [...defs];
  let lastErrors: string[] = [];

  while (remaining.length > 0) {
    const nextRemaining: ChipDefinition[] = [];
    const nextErrors: string[] = [];
    let progressed = false;

    for (const def of remaining) {
      const res = registerChip(def);
      if (res.ok) {
        progressed = true;
      } else {
        nextRemaining.push(def);
        nextErrors.push(res.error);
      }
    }

    if (!progressed) {
      lastErrors = nextErrors;
      remaining = nextRemaining;
      break;
    }

    remaining = nextRemaining;
    lastErrors = nextErrors;
  }

  if (remaining.length > 0) {
    return { ok: false, error: lastErrors[0] ?? 'Failed to register chip definitions.' };
  }

  return { ok: true };
}

export function getChipDefinition(id: string): ChipDefinition | undefined {
  return chipRegistry.get(id);
}

export function listChipDefinitions(): ChipDefinition[] {
  return Array.from(chipRegistry.values());
}
