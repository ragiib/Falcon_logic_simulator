import type { ParamValues } from '@/engine/types';
import { getTemplate } from './templates';
import { CURRENT_SCHEMA_VERSION, type Circuit, type CircuitComponent, type Wire } from './types';

const DEFAULT_PARAMS: Record<string, ParamValues> = {
  inputSwitch: { value: false },
  clock: { value: false },
  and: { inputs: 2 },
  or: { inputs: 2 },
  nand: { inputs: 2 },
  nor: { inputs: 2 },
  xor: { inputs: 2 },
  xnor: { inputs: 2 },
  not: {},
  outputLed: {},
  dff: { asyncControls: false },
  srff: { asyncControls: false },
  jkff: { asyncControls: false },
  tff: { asyncControls: false },
  register: { bits: 4, loadEnable: false, asyncClear: false },
  shiftRegister: { bits: 4, asyncClear: false },
  counter: { bits: 4, upDown: false, enable: false, asyncClear: false, carryOut: false },
  mux: { selectBits: 1 },
  demux: { selectBits: 1 },
  decoder: { bits: 2 },
  priorityEncoder: { bits: 2 },
  comparator: { bits: 1 },
};

export class ExampleCircuitBuilder {
  private readonly circuitName: string;
  private readonly components: CircuitComponent[] = [];
  private readonly wires: Wire[] = [];
  private wireCounter = 1;

  constructor(name: string) {
    this.circuitName = name;
  }

  add(id: string, type: string, x: number, y: number, params?: ParamValues, label?: string): this {
    const baseParams = DEFAULT_PARAMS[type] ?? {};
    const comp: CircuitComponent = {
      id,
      type,
      position: { x, y },
      params: params ? { ...baseParams, ...params } : { ...baseParams },
    };
    if (label !== undefined) {
      comp.label = label;
    }
    this.components.push(comp);
    return this;
  }

  wire(from: `${string}.${string}`, to: `${string}.${string}`): this {
    const [fromComp, fromPin] = from.split('.') as [string, string];
    const [toComp, toPin] = to.split('.') as [string, string];
    this.wires.push({
      id: `w${this.wireCounter++}`,
      from: { componentId: fromComp, pinId: fromPin },
      to: { componentId: toComp, pinId: toPin },
    });
    return this;
  }

  build(): Circuit {
    return {
      version: CURRENT_SCHEMA_VERSION,
      name: this.circuitName,
      components: this.components,
      wires: this.wires,
    };
  }
}

export function buildExampleCircuit(
  name: string,
  define: (b: ExampleCircuitBuilder) => void,
): Circuit {
  const builder = new ExampleCircuitBuilder(name);
  define(builder);
  return builder.build();
}

export function circuitFromTemplate(templateId: string, name: string): Circuit {
  const template = getTemplate(templateId);
  if (!template) {
    return {
      version: CURRENT_SCHEMA_VERSION,
      name,
      components: [],
      wires: [],
    };
  }
  const components = template.fragment.components.map((c) => ({
    ...c,
    position: { ...c.position },
    params: { ...c.params },
  }));
  const wires = template.fragment.wires.map((w) => ({
    id: w.id,
    from: { ...w.from },
    to: { ...w.to },
  }));
  return {
    version: CURRENT_SCHEMA_VERSION,
    name,
    components,
    wires,
  };
}
