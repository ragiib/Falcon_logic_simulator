import {
  type ChipInnerComponent,
  type ChipSource,
  MAX_CHIP_NAME_LENGTH,
  type SimWire,
  createChipDefinition,
} from '@/engine';
import type { Circuit } from '@/model';

export interface ChipPreviewPort {
  label: string;
}

export interface ChipDraftPreview {
  inputs: ChipPreviewPort[];
  outputs: ChipPreviewPort[];
  error: string | null;
  chipId: string | null;
}

export function buildChipSource(circuit: Circuit): ChipSource {
  const components: ChipInnerComponent[] = circuit.components.map((c) => {
    const inner: ChipInnerComponent = {
      id: c.id,
      type: c.type,
      position: { x: c.position.x, y: c.position.y },
      params: { ...c.params },
    };
    if (c.label !== undefined) {
      inner.label = c.label;
    }
    return inner;
  });

  const wires: SimWire[] = circuit.wires.map((w) => ({
    id: w.id,
    from: { componentId: w.from.componentId, pinId: w.from.pinId },
    to: { componentId: w.to.componentId, pinId: w.to.pinId },
  }));

  return { components, wires };
}

function isNameError(error: string): boolean {
  return (
    error === 'Give the chip a name.' ||
    error === `Chip names can be at most ${MAX_CHIP_NAME_LENGTH} characters.`
  );
}

export function previewChip(circuit: Circuit, name: string): ChipDraftPreview {
  try {
    const source = buildChipSource(circuit);
    const result = createChipDefinition(source, name);
    if (result.ok) {
      return {
        inputs: result.chip.inputs.map((p) => ({ label: p.label })),
        outputs: result.chip.outputs.map((p) => ({ label: p.label })),
        error: null,
        chipId: result.chip.id,
      };
    }

    if (isNameError(result.error)) {
      const placeholderResult = createChipDefinition(source, 'chip');
      if (placeholderResult.ok) {
        return {
          inputs: placeholderResult.chip.inputs.map((p) => ({ label: p.label })),
          outputs: placeholderResult.chip.outputs.map((p) => ({ label: p.label })),
          error: result.error,
          chipId: null,
        };
      }
    }

    return {
      inputs: [],
      outputs: [],
      error: result.error,
      chipId: null,
    };
  } catch {
    return {
      inputs: [],
      outputs: [],
      error: 'Unable to preview chip.',
      chipId: null,
    };
  }
}
