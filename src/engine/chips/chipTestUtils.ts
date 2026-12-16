import type { ParamValues } from '../types';
import type { SimWire } from '../simTypes';
import type { ChipDefinition, ChipInnerComponent, ChipSource } from './types';
import { chipTypeOf } from './chipRegistry';

function defaultParamsFor(type: string): ParamValues {
  if (type === 'inputSwitch' || type === 'clock') {
    return { value: false };
  }
  if (
    type === 'and' ||
    type === 'or' ||
    type === 'nand' ||
    type === 'nor' ||
    type === 'xor' ||
    type === 'xnor'
  ) {
    return { inputs: 2 };
  }
  if (type === 'dff' || type === 'srff' || type === 'jkff' || type === 'tff') {
    return { asyncControls: false };
  }
  return {};
}

export function comp(
  id: string,
  type: string,
  x: number,
  y: number,
  params?: ParamValues,
  label?: string,
): ChipInnerComponent {
  const mergedParams: ParamValues = { ...defaultParamsFor(type), ...params };
  const result: ChipInnerComponent = {
    id,
    type,
    position: { x, y },
    params: mergedParams,
  };
  if (label !== undefined) {
    result.label = label;
  }
  return result;
}

export function w(id: string, fromRef: string, toRef: string): SimWire {
  const fromDot = fromRef.indexOf('.');
  const toDot = toRef.indexOf('.');
  if (fromDot === -1 || toDot === -1) {
    throw new Error(`Invalid pin ref: ${fromRef} -> ${toRef}`);
  }
  return {
    id,
    from: { componentId: fromRef.slice(0, fromDot), pinId: fromRef.slice(fromDot + 1) },
    to: { componentId: toRef.slice(0, toDot), pinId: toRef.slice(toDot + 1) },
  };
}

export function halfAdderSource(): ChipSource {
  return {
    components: [
      comp('sw_a', 'inputSwitch', 0, 0, undefined, 'A'),
      comp('sw_b', 'inputSwitch', 0, 64, undefined, 'B'),
      comp('xor1', 'xor', 160, 0),
      comp('and1', 'and', 160, 64),
      comp('led_sum', 'outputLed', 320, 0, undefined, 'Sum'),
      comp('led_carry', 'outputLed', 320, 64, undefined, 'Carry'),
    ],
    wires: [
      w('w1', 'sw_a.out', 'xor1.in0'),
      w('w2', 'sw_b.out', 'xor1.in1'),
      w('w3', 'sw_a.out', 'and1.in0'),
      w('w4', 'sw_b.out', 'and1.in1'),
      w('w5', 'xor1.out', 'led_sum.in'),
      w('w6', 'and1.out', 'led_carry.in'),
    ],
  };
}

export function dffSource(): ChipSource {
  return {
    components: [
      comp('sw_d', 'inputSwitch', 0, 0, undefined, 'D'),
      comp('sw_clk', 'inputSwitch', 0, 64, undefined, 'CLK'),
      comp('dff1', 'dff', 160, 0),
      comp('led_q', 'outputLed', 320, 0, undefined, 'Q'),
    ],
    wires: [
      w('w1', 'sw_d.out', 'dff1.d'),
      w('w2', 'sw_clk.out', 'dff1.clk'),
      w('w3', 'dff1.q', 'led_q.in'),
    ],
  };
}

export function srLatchSource(): ChipSource {
  return {
    components: [
      comp('sw_s', 'inputSwitch', 0, 0, { value: true }, 'S'),
      comp('sw_r', 'inputSwitch', 0, 64, { value: false }, 'R'),
      comp('nor1', 'nor', 160, 0),
      comp('nor2', 'nor', 160, 64),
      comp('led_q', 'outputLed', 320, 0, undefined, 'Q'),
      comp('led_qbar', 'outputLed', 320, 64, undefined, 'Qbar'),
    ],
    wires: [
      w('w1', 'sw_r.out', 'nor1.in0'),
      w('w2', 'nor2.out', 'nor1.in1'),
      w('w3', 'sw_s.out', 'nor2.in0'),
      w('w4', 'nor1.out', 'nor2.in1'),
      w('w5', 'nor1.out', 'led_q.in'),
      w('w6', 'nor2.out', 'led_qbar.in'),
    ],
  };
}

export function passthroughSource(): ChipSource {
  return {
    components: [
      comp('sw_x', 'inputSwitch', 0, 0, undefined, 'X'),
      comp('led_y', 'outputLed', 160, 0, undefined, 'Y'),
    ],
    wires: [w('w1', 'sw_x.out', 'led_y.in')],
  };
}

export function wrapChipCircuit(
  def: ChipDefinition,
  instanceId = 'u1',
  switchValues: readonly boolean[] = [],
  options?: { name?: string },
) {
  const components: ChipInnerComponent[] = [];
  const wires: SimWire[] = [];
  const switchIds: string[] = [];
  const ledIds: string[] = [];
  const inWireIds: string[] = [];
  const outWireIds: string[] = [];

  def.inputs.forEach((port, idx) => {
    const swId = `in_${idx}`;
    switchIds.push(swId);
    components.push(
      comp(swId, 'inputSwitch', 0, idx * 64, { value: switchValues[idx] ?? false }, port.label),
    );
    const wireId = `wi_${idx}`;
    inWireIds.push(wireId);
    wires.push(w(wireId, `${swId}.out`, `${instanceId}.${port.pinId}`));
  });

  components.push(comp(instanceId, chipTypeOf(def.id), 192, 0, {}));

  def.outputs.forEach((port, idx) => {
    const ledId = `out_${idx}`;
    ledIds.push(ledId);
    components.push(comp(ledId, 'outputLed', 384, idx * 64, {}, port.label));
    const wireId = `wo_${idx}`;
    outWireIds.push(wireId);
    wires.push(w(wireId, `${instanceId}.${port.pinId}`, `${ledId}.in`));
  });

  return {
    circuit: {
      version: 1 as const,
      name: options?.name ?? `${def.name} test`,
      components,
      wires,
    },
    switchIds,
    ledIds,
    inWireIds,
    outWireIds,
  };
}
