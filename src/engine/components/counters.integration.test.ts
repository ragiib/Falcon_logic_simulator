import { describe, expect, it } from 'vitest';
import {
  carryOverState,
  compileCircuit,
  createInitialState,
  getOutputPinValue,
  settle,
  type CompiledCircuit,
  type SimCircuit,
  type SimState,
} from '@/engine';
import { CircuitBuilder } from '@/engine/testing/builder';

function readBits(state: SimState, componentId: string, bits: number): number {
  let val = 0;
  for (let i = 0; i < bits; i++) {
    val |= getOutputPinValue(state, componentId, `q${i}`) << i;
  }
  return val;
}

function stepClockPhase(
  prevComp: CompiledCircuit | null,
  prevState: SimState | null,
  circuit: SimCircuit,
): { comp: CompiledCircuit; state: SimState } {
  const nextComp = compileCircuit(circuit);
  const startState =
    prevComp && prevState
      ? carryOverState(prevComp, prevState, nextComp)
      : createInitialState(nextComp);
  const res = settle(nextComp, startState);
  expect(res.status).toBe('stable');
  return { comp: nextComp, state: res.state };
}

describe('counter integration', () => {
  it('4-bit counter with clock and LEDs counts 1..6 across 6 full clock pulses', () => {
    function buildCounterCircuit(clkVal: boolean): SimCircuit {
      return new CircuitBuilder()
        .add('clk', 'clock', { value: clkVal })
        .add('ctr', 'counter', { bits: 4 })
        .add('led0', 'outputLed', {})
        .add('led1', 'outputLed', {})
        .add('led2', 'outputLed', {})
        .add('led3', 'outputLed', {})
        .connect('clk.out', 'ctr.clk')
        .connect('ctr.q0', 'led0.in')
        .connect('ctr.q1', 'led1.in')
        .connect('ctr.q2', 'led2.in')
        .connect('ctr.q3', 'led3.in')
        .build();
    }

    let { comp, state } = stepClockPhase(null, null, buildCounterCircuit(false));
    expect(readBits(state, 'ctr', 4)).toBe(0);

    for (let pulse = 1; pulse <= 6; pulse++) {
      // Rising edge
      ({ comp, state } = stepClockPhase(comp, state, buildCounterCircuit(true)));
      expect(readBits(state, 'ctr', 4)).toBe(pulse);
      // Falling edge before next pulse
      ({ comp, state } = stepClockPhase(comp, state, buildCounterCircuit(false)));
      expect(readBits(state, 'ctr', 4)).toBe(pulse);
    }
  });

  it('counts up 3 pulses then down 2 pulses with upDown switch', () => {
    function buildUpDownCircuit(clkVal: boolean, downVal: boolean): SimCircuit {
      return new CircuitBuilder()
        .add('clk', 'clock', { value: clkVal })
        .add('sw_down', 'inputSwitch', { value: downVal })
        .add('ctr', 'counter', { bits: 4, upDown: true })
        .connect('clk.out', 'ctr.clk')
        .connect('sw_down.out', 'ctr.down')
        .build();
    }

    let { comp, state } = stepClockPhase(null, null, buildUpDownCircuit(false, false));
    expect(readBits(state, 'ctr', 4)).toBe(0);

    // Count up 3 pulses
    for (let i = 0; i < 3; i++) {
      ({ comp, state } = stepClockPhase(comp, state, buildUpDownCircuit(true, false)));
      ({ comp, state } = stepClockPhase(comp, state, buildUpDownCircuit(false, false)));
    }
    expect(readBits(state, 'ctr', 4)).toBe(3);

    // Set down switch to 1, count down 2 pulses
    ({ comp, state } = stepClockPhase(comp, state, buildUpDownCircuit(false, true)));
    for (let i = 0; i < 2; i++) {
      ({ comp, state } = stepClockPhase(comp, state, buildUpDownCircuit(true, true)));
      ({ comp, state } = stepClockPhase(comp, state, buildUpDownCircuit(false, true)));
    }
    expect(readBits(state, 'ctr', 4)).toBe(1);
  });

  it('cascades two 2-bit counters via carryOut -> enable on shared clock across k = 0..16', () => {
    function buildCascadeCircuit(clkVal: boolean): SimCircuit {
      return new CircuitBuilder()
        .add('clk', 'clock', { value: clkVal })
        .add('ctrA', 'counter', { bits: 2, carryOut: true })
        .add('ctrB', 'counter', { bits: 2, enable: true })
        .connect('clk.out', 'ctrA.clk')
        .connect('clk.out', 'ctrB.clk')
        .connect('ctrA.co', 'ctrB.en')
        .build();
    }

    // k = 0
    let { comp, state } = stepClockPhase(null, null, buildCascadeCircuit(false));
    const readTotal = (s: SimState) => (readBits(s, 'ctrB', 2) << 2) | readBits(s, 'ctrA', 2);
    expect(readTotal(state)).toBe(0);

    // k = 1..16
    for (let k = 1; k <= 16; k++) {
      ({ comp, state } = stepClockPhase(comp, state, buildCascadeCircuit(true)));
      expect(readTotal(state)).toBe(k % 16);

      ({ comp, state } = stepClockPhase(comp, state, buildCascadeCircuit(false)));
      expect(readTotal(state)).toBe(k % 16);
    }
  });
});
