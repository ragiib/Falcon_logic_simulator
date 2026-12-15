import { describe, expect, it } from 'vitest';
import type { Circuit } from '@/model/types';
import { compileCircuit, createInitialState, settle } from '@/engine';
import { deriveChannels } from './timingChannels';
import { appendSample, sampleFromState, type TimingSample } from './timingSamples';

describe('timingSamples', () => {
  it('samples values from switch -> LED circuit (1, 1 for true, 0, 0 for false)', () => {
    const makeCircuit = (switchOn: boolean): Circuit => ({
      version: 1,
      name: 'Switch LED',
      components: [
        { id: 'sw1', type: 'inputSwitch', position: { x: 0, y: 0 }, params: { value: switchOn } },
        { id: 'led1', type: 'outputLed', position: { x: 100, y: 0 }, params: {} },
      ],
      wires: [
        {
          id: 'w1',
          from: { componentId: 'sw1', pinId: 'out' },
          to: { componentId: 'led1', pinId: 'in' },
        },
      ],
    });

    const cOn = makeCircuit(true);
    const channelsOn = deriveChannels(cOn);
    const compOn = compileCircuit(cOn);
    const sOn = settle(compOn, createInitialState(compOn)).state;
    const sampleOn = sampleFromState(channelsOn, compOn, sOn);
    expect(sampleOn.values).toEqual([1, 1]);

    const cOff = makeCircuit(false);
    const channelsOff = deriveChannels(cOff);
    const compOff = compileCircuit(cOff);
    const sOff = settle(compOff, createInitialState(compOff)).state;
    const sampleOff = sampleFromState(channelsOff, compOff, sOff);
    expect(sampleOff.values).toEqual([0, 0]);
  });

  it('reads output pin value for a clock channel', () => {
    const circuit: Circuit = {
      version: 1,
      name: 'Clock Circuit',
      components: [
        { id: 'clk1', type: 'clock', position: { x: 0, y: 0 }, params: { value: true } },
      ],
      wires: [],
    };
    const channels = deriveChannels(circuit);
    const compiled = compileCircuit(circuit);
    const state = settle(compiled, createInitialState(compiled)).state;
    const sample = sampleFromState(channels, compiled, state);
    expect(sample.values).toEqual([1]);
  });

  describe('appendSample', () => {
    it('never mutates input array, appends in order, and drops oldest beyond max', () => {
      const s1: TimingSample = { values: [0, 0, 0] };
      const s2: TimingSample = { values: [0, 0, 1] };
      const s3: TimingSample = { values: [0, 1, 0] };
      const s4: TimingSample = { values: [0, 1, 1] };
      const s5: TimingSample = { values: [1, 0, 0] };

      const history: TimingSample[] = [s1, s2];
      const frozenHistory = Object.freeze([...history]);

      const res3 = appendSample(frozenHistory, s3, 3);
      expect(res3).toHaveLength(3);
      expect(res3).toEqual([s1, s2, s3]);
      expect(frozenHistory).toHaveLength(2); // no mutation

      const res4 = appendSample(res3, s4, 3);
      expect(res4).toHaveLength(3);
      expect(res4).toEqual([s2, s3, s4]);

      const res5 = appendSample(res4, s5, 3);
      expect(res5).toHaveLength(3);
      expect(res5).toEqual([s3, s4, s5]);
    });
  });
});
