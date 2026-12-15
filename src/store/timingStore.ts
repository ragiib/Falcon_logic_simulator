import { create } from 'zustand';
import type { Circuit } from '@/model';
import type { CompiledCircuit, SimState } from '@/engine';
import {
  appendSample,
  channelsKey,
  deriveChannels,
  sampleFromState,
  type TimingChannel,
  type TimingSample,
} from '@/model';

export interface TimingStoreState {
  channels: TimingChannel[];
  channelsKey: string;
  samples: TimingSample[];
  recording: boolean;

  record: (circuit: Circuit, compiled: CompiledCircuit, state: SimState) => void;
  clear: () => void;
  setRecording: (recording: boolean) => void;
  reset: () => void;
}

export const useTimingStore = create<TimingStoreState>((set, get) => ({
  channels: [],
  channelsKey: '',
  samples: [],
  recording: true,

  record: (circuit: Circuit, compiled: CompiledCircuit, state: SimState) => {
    if (!get().recording) {
      return;
    }

    const nextChannels = deriveChannels(circuit);
    const nextKey = channelsKey(nextChannels);

    let currentChannels = get().channels;
    let currentKey = get().channelsKey;
    let currentSamples = get().samples;

    if (nextKey !== currentKey) {
      currentChannels = nextChannels;
      currentKey = nextKey;
      currentSamples = [];
    }

    if (currentChannels.length === 0) {
      set({
        channels: currentChannels,
        channelsKey: currentKey,
        samples: currentSamples,
      });
      return;
    }

    const sample = sampleFromState(currentChannels, compiled, state);
    const nextSamples = appendSample(currentSamples, sample);

    set({
      channels: currentChannels,
      channelsKey: currentKey,
      samples: nextSamples,
    });
  },

  clear: () => {
    set({ samples: [] });
  },

  setRecording: (recording: boolean) => {
    set({ recording });
  },

  reset: () => {
    set({
      channels: [],
      channelsKey: '',
      samples: [],
    });
  },
}));
