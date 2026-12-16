import type { ComponentDefinition } from '@/engine/types';

/**
 * Internal identity buffer used when flattening custom chip boundaries.
 * Introduces one tick of delay per boundary crossing.
 */
export const chipPortDefinition: ComponentDefinition<null> = {
  type: 'chipPort',
  label: 'Chip Port',
  category: 'custom',
  params: [],
  getPins: () => [
    { id: 'in', label: 'In', direction: 'input' },
    { id: 'out', label: 'Out', direction: 'output' },
  ],
  initState: () => null,
  evaluate: (ctx) => ({
    outputs: { out: ctx.inputs['in'] ?? 0 },
    nextState: null,
  }),
};
