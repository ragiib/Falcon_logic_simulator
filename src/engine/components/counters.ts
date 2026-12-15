import type { ComponentDefinition, PinDefinition, Signal } from '@/engine/types';
import { readBooleanParam, readNumberParam } from '@/engine/params';
import { isRisingEdge } from './sequential';

export interface CounterState {
  count: number;
  prevClk: Signal;
}

export const counterDefinition: ComponentDefinition<CounterState> = {
  type: 'counter',
  label: 'Counter',
  category: 'sequential',
  params: [
    {
      id: 'bits',
      label: 'Bits',
      type: 'number',
      default: 4,
      min: 2,
      max: 8,
    },
    {
      id: 'upDown',
      label: 'Up/down control',
      type: 'boolean',
      default: false,
    },
    {
      id: 'enable',
      label: 'Enable pin',
      type: 'boolean',
      default: false,
    },
    {
      id: 'asyncClear',
      label: 'Async clear',
      type: 'boolean',
      default: false,
    },
    {
      id: 'carryOut',
      label: 'Carry out',
      type: 'boolean',
      default: false,
    },
  ],
  getPins: (params) => {
    const n = readNumberParam(params, 'bits', 4, 2, 8);
    const upDown = readBooleanParam(params, 'upDown', false);
    const enable = readBooleanParam(params, 'enable', false);
    const asyncClear = readBooleanParam(params, 'asyncClear', false);
    const carryOut = readBooleanParam(params, 'carryOut', false);

    const pins: PinDefinition[] = [{ id: 'clk', label: 'CLK', direction: 'input' }];
    if (enable) {
      pins.push({ id: 'en', label: 'EN', direction: 'input' });
    }
    if (upDown) {
      pins.push({ id: 'down', label: 'DOWN', direction: 'input' });
    }
    if (asyncClear) {
      pins.push({ id: 'clr', label: 'CLR', direction: 'input' });
    }
    for (let i = 0; i < n; i++) {
      pins.push({ id: `q${i}`, label: `Q${i}`, direction: 'output' });
    }
    if (carryOut) {
      pins.push({ id: 'co', label: 'CO', direction: 'output' });
    }
    return pins;
  },
  initState: () => ({ count: 0, prevClk: 0 }),
  evaluate: (ctx) => {
    const n = readNumberParam(ctx.params, 'bits', 4, 2, 8);
    const upDown = readBooleanParam(ctx.params, 'upDown', false);
    const enable = readBooleanParam(ctx.params, 'enable', false);
    const asyncClear = readBooleanParam(ctx.params, 'asyncClear', false);
    const carryOut = readBooleanParam(ctx.params, 'carryOut', false);

    const size = 1 << n;
    const max = size - 1;

    const rawCount = ctx.state?.count;
    const truncated =
      typeof rawCount === 'number' && Number.isFinite(rawCount) ? Math.trunc(rawCount) : 0;
    let count = ((truncated % size) + size) % size;

    const prevClk: Signal = ctx.state?.prevClk === 1 ? 1 : 0;
    const clk = ((ctx.inputs['clk'] ?? 0) === 1 ? 1 : 0) as Signal;
    const isCountingDown = upDown && (ctx.inputs['down'] ?? 0) === 1;

    if (asyncClear && (ctx.inputs['clr'] ?? 0) === 1) {
      count = 0;
    } else if (isRisingEdge(prevClk, clk) && (!enable || (ctx.inputs['en'] ?? 0) === 1)) {
      count = isCountingDown ? (count - 1 + size) % size : (count + 1) % size;
    }

    const outputs: Record<string, Signal> = {};
    for (let i = 0; i < n; i++) {
      outputs[`q${i}`] = ((count >> i) & 1) as Signal;
    }

    // Carry-out reflects the resulting count so cascaded counters work under the unit-delay model.
    if (carryOut) {
      outputs['co'] = isCountingDown ? (count === 0 ? 1 : 0) : count === max ? 1 : 0;
    }

    return {
      outputs,
      nextState: {
        count,
        prevClk: clk,
      },
    };
  },
};

export const counterDefinitions = [counterDefinition];
