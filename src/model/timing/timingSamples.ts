import type { CompiledCircuit, Signal, SimState } from '@/engine';
import { getInputPinValue, getOutputPinValue } from '@/engine';
import type { TimingChannel } from './timingChannels';

export const MAX_TIMING_SAMPLES = 256;

export interface TimingSample {
  values: Signal[];
}

/**
 * Samples signal values for all channels from the current simulation state.
 * Inputs and clocks read their 'out' pin value; outputs read their 'in' input pin value.
 */
export function sampleFromState(
  channels: readonly TimingChannel[],
  compiled: CompiledCircuit,
  state: SimState,
): TimingSample {
  const values: Signal[] = channels.map((ch) => {
    if (ch.kind === 'output') {
      return getInputPinValue(compiled, state, ch.componentId, 'in');
    }
    return getOutputPinValue(state, ch.componentId, 'out');
  });
  return { values };
}

/**
 * Appends a sample to the sample history array, dropping the oldest samples if length exceeds max.
 * Never mutates the input array.
 */
export function appendSample(
  history: readonly TimingSample[],
  sample: TimingSample,
  max: number = MAX_TIMING_SAMPLES,
): TimingSample[] {
  const next = [...history, sample];
  if (next.length > max) {
    return next.slice(next.length - max);
  }
  return next;
}
