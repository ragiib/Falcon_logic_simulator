import { describe, expect, it } from 'vitest';
import type { ParamValues, Signal } from '@/engine/types';
import { counterDefinition, type CounterState } from './counters';

function pulseClock(state: CounterState, params: ParamValues, inputs: Record<string, Signal> = {}) {
  const low = counterDefinition.evaluate({
    inputs: { ...inputs, clk: 0 },
    state,
    params,
  });
  return counterDefinition.evaluate({
    inputs: { ...inputs, clk: 1 },
    state: low.nextState,
    params,
  });
}

describe('counter', () => {
  it('counts 1, 2, 3, 0 on four rising edges for 2-bit counter and holds without rising edge', () => {
    const params = { bits: 2 };
    let state = counterDefinition.initState(params);
    expect(state).toEqual({ count: 0, prevClk: 0 });

    const counts: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = pulseClock(state, params);
      state = res.nextState;
      counts.push(res.nextState.count);
    }
    expect(counts).toEqual([1, 2, 3, 0]);

    // No edge (clk steady at 0) -> holds
    const holdLow = counterDefinition.evaluate({
      inputs: { clk: 0 },
      state: { count: 2, prevClk: 0 },
      params,
    });
    expect(holdLow.nextState.count).toBe(2);

    // Steady at 1 -> holds
    const holdHigh = counterDefinition.evaluate({
      inputs: { clk: 1 },
      state: { count: 2, prevClk: 1 },
      params,
    });
    expect(holdHigh.nextState.count).toBe(2);

    // Falling edge (1 -> 0) -> holds
    const falling = counterDefinition.evaluate({
      inputs: { clk: 0 },
      state: { count: 2, prevClk: 1 },
      params,
    });
    expect(falling.nextState.count).toBe(2);
    expect(falling.nextState.prevClk).toBe(0);
  });

  it('wraps from 7 to 0 in a 3-bit counter and outputs binary q bits after every edge', () => {
    const params = { bits: 3 };
    let state = counterDefinition.initState(params);
    const expected = [
      [1, 0, 0], // 1
      [0, 1, 0], // 2
      [1, 1, 0], // 3
      [0, 0, 1], // 4
      [1, 0, 1], // 5
      [0, 1, 1], // 6
      [1, 1, 1], // 7
      [0, 0, 0], // 0
      [1, 0, 0], // 1
    ];

    for (let i = 0; i < 9; i++) {
      const res = pulseClock(state, params);
      state = res.nextState;
      expect([res.outputs['q0'], res.outputs['q1'], res.outputs['q2']]).toEqual(expected[i]);
    }
  });

  it('supports upDown control and ignores down input when upDown is false', () => {
    // upDown true: down=1 counts 0 -> 3 -> 2 -> 1 -> 0
    const paramsUpDown = { bits: 2, upDown: true };
    let state = counterDefinition.initState(paramsUpDown);

    const downSeq: number[] = [];
    for (let i = 0; i < 4; i++) {
      const res = pulseClock(state, paramsUpDown, { down: 1 });
      state = res.nextState;
      downSeq.push(state.count);
    }
    expect(downSeq).toEqual([3, 2, 1, 0]);

    // down=0 counts up
    const resUp = pulseClock(state, paramsUpDown, { down: 0 });
    expect(resUp.nextState.count).toBe(1);

    // upDown false: down=1 is ignored, still counts up
    const paramsNoUpDown = { bits: 2, upDown: false };
    const resIgnored = pulseClock({ count: 0, prevClk: 0 }, paramsNoUpDown, { down: 1 });
    expect(resIgnored.nextState.count).toBe(1);
  });

  it('supports enable pin and ignores en when enable is false', () => {
    const paramsEn = { bits: 2, enable: true };
    let state = counterDefinition.initState(paramsEn);

    // en=0 holds
    const resHold = pulseClock(state, paramsEn, { en: 0 });
    expect(resHold.nextState.count).toBe(0);
    state = resHold.nextState;

    // en=1 counts
    const resCount = pulseClock(state, paramsEn, { en: 1 });
    expect(resCount.nextState.count).toBe(1);

    // enable false: en=0 is ignored, still counts
    const paramsNoEn = { bits: 2, enable: false };
    const resIgnored = pulseClock({ count: 0, prevClk: 0 }, paramsNoEn, { en: 0 });
    expect(resIgnored.nextState.count).toBe(1);
  });

  it('supports asyncClear and ignores clr when asyncClear is false', () => {
    const paramsClr = { bits: 3, asyncClear: true };

    // clr=1 zeroes immediately without an edge
    const resNoEdge = counterDefinition.evaluate({
      inputs: { clk: 0, clr: 1 },
      state: { count: 5, prevClk: 0 },
      params: paramsClr,
    });
    expect(resNoEdge.nextState.count).toBe(0);
    expect(resNoEdge.outputs).toEqual({ q0: 0, q1: 0, q2: 0 });

    // clr=1 wins over simultaneous rising edge
    const resEdge = counterDefinition.evaluate({
      inputs: { clk: 1, clr: 1 },
      state: { count: 5, prevClk: 0 },
      params: paramsClr,
    });
    expect(resEdge.nextState.count).toBe(0);

    // asyncClear false: clr=1 is ignored
    const paramsNoClr = { bits: 3, asyncClear: false };
    const resIgnored = counterDefinition.evaluate({
      inputs: { clk: 0, clr: 1 },
      state: { count: 5, prevClk: 0 },
      params: paramsNoClr,
    });
    expect(resIgnored.nextState.count).toBe(5);
  });

  it('computes carryOut based on resulting count and current direction', () => {
    // Up-counting 2-bit counter: co is 1 at count 3 (max)
    const paramsUp = { bits: 2, carryOut: true };
    let state: CounterState = { count: 0, prevClk: 0 };
    const coUp: Signal[] = [];

    // Check at initial count 0
    const res0 = counterDefinition.evaluate({ inputs: { clk: 0 }, state, params: paramsUp });
    coUp.push(res0.outputs['co'] ?? 0);

    // Step through counts 1, 2, 3
    for (let i = 1; i <= 3; i++) {
      const res = pulseClock(state, paramsUp);
      state = res.nextState;
      coUp.push(res.outputs['co'] ?? 0);
    }
    expect(coUp).toEqual([0, 0, 0, 1]);

    // Down-counting 2-bit counter: co is 1 at count 0
    const paramsDown = { bits: 2, upDown: true, carryOut: true };
    const coDown: Signal[] = [];
    let dState: CounterState = { count: 2, prevClk: 0 };

    // Count 2 -> 1 -> 0 -> 3
    const d1 = pulseClock(dState, paramsDown, { down: 1 });
    coDown.push(d1.outputs['co'] ?? 0); // count 1 -> co 0
    const d2 = pulseClock(d1.nextState, paramsDown, { down: 1 });
    coDown.push(d2.outputs['co'] ?? 0); // count 0 -> co 1
    const d3 = pulseClock(d2.nextState, paramsDown, { down: 1 });
    coDown.push(d3.outputs['co'] ?? 0); // count 3 -> co 0
    expect(coDown).toEqual([0, 1, 0]);

    // carryOut false: co absent from outputs
    const resNoCo = counterDefinition.evaluate({
      inputs: { clk: 0 },
      state: { count: 3, prevClk: 0 },
      params: { bits: 2, carryOut: false },
    });
    expect('co' in resNoCo.outputs).toBe(false);
  });

  it('defines pin ids and order accurately across options', () => {
    expect(counterDefinition.getPins({}).map((p) => p.id)).toEqual(['clk', 'q0', 'q1', 'q2', 'q3']);
    expect(counterDefinition.getPins({ bits: 2 }).map((p) => p.id)).toEqual(['clk', 'q0', 'q1']);
    expect(
      counterDefinition
        .getPins({
          bits: 3,
          enable: true,
          upDown: true,
          asyncClear: true,
          carryOut: true,
        })
        .map((p) => p.id),
    ).toEqual(['clk', 'en', 'down', 'clr', 'q0', 'q1', 'q2', 'co']);

    // Each option alone
    expect(counterDefinition.getPins({ bits: 2, enable: true }).map((p) => p.id)).toEqual([
      'clk',
      'en',
      'q0',
      'q1',
    ]);
    expect(counterDefinition.getPins({ bits: 2, upDown: true }).map((p) => p.id)).toEqual([
      'clk',
      'down',
      'q0',
      'q1',
    ]);
    expect(counterDefinition.getPins({ bits: 2, asyncClear: true }).map((p) => p.id)).toEqual([
      'clk',
      'clr',
      'q0',
      'q1',
    ]);
    expect(counterDefinition.getPins({ bits: 2, carryOut: true }).map((p) => p.id)).toEqual([
      'clk',
      'q0',
      'q1',
      'co',
    ]);
  });

  it('clamps bits parameter and falls back for bad option types', () => {
    expect(counterDefinition.getPins({ bits: 0 }).map((p) => p.id)).toEqual(['clk', 'q0', 'q1']);
    expect(counterDefinition.getPins({ bits: 99 }).map((p) => p.id)).toHaveLength(1 + 8);
    expect(
      counterDefinition.getPins({ bits: 'abc' as unknown as number }).map((p) => p.id),
    ).toHaveLength(1 + 4);

    const pinsBadOpts = counterDefinition.getPins({
      bits: 2,
      upDown: 'yes' as unknown as boolean,
      enable: 1 as unknown as boolean,
      asyncClear: null as unknown as boolean,
      carryOut: {} as unknown as boolean,
    });
    expect(pinsBadOpts.map((p) => p.id)).toEqual(['clk', 'q0', 'q1']);
  });

  it('handles malformed stored state without throwing and yields valid range', () => {
    const params = { bits: 2 }; // size 4 -> 0..3
    const cases: Array<unknown> = [
      { count: Number.NaN, prevClk: 0 },
      { count: -1, prevClk: 0 },
      { count: 999, prevClk: 0 },
      { count: 'bad', prevClk: 0 },
      undefined,
      null,
      {},
    ];

    for (const badState of cases) {
      const res = counterDefinition.evaluate({
        inputs: { clk: 0 },
        state: badState as CounterState,
        params,
      });
      expect(res.nextState.count).toBeGreaterThanOrEqual(0);
      expect(res.nextState.count).toBeLessThanOrEqual(3);
      expect(Object.keys(res.outputs)).toEqual(['q0', 'q1']);
    }

    // Specific check: -1 wraps to 3 in 2-bit counter
    const resNeg = counterDefinition.evaluate({
      inputs: { clk: 0 },
      state: { count: -1, prevClk: 0 },
      params,
    });
    expect(resNeg.nextState.count).toBe(3);
    expect(resNeg.outputs).toEqual({ q0: 1, q1: 1 });
  });
});
