import { create } from 'zustand';
import { type ChipDefinition, registerChip } from '@/engine';
import type { StorageLike, StorageResult } from '@/store/circuitLibrary';
import {
  type ChipSummary,
  deleteChip,
  listChips,
  registerStoredChips,
  saveChip,
} from '@/store/chipLibrary';

export interface ChipStoreState {
  chips: ChipSummary[];
  version: number;
  refresh: (storage: StorageLike) => void;
  init: (storage: StorageLike | null) => void;
  addChip: (
    storage: StorageLike | null,
    def: ChipDefinition,
  ) => { ok: true } | { ok: false; error: string };
  removeChip: (storage: StorageLike, id: string) => StorageResult<{}>;
}

export const useChipStore = create<ChipStoreState>((set, get) => ({
  chips: [],
  version: 0,

  refresh: (storage) => {
    const chips = listChips(storage);
    set((state) => ({
      chips,
      version: state.version + 1,
    }));
  },

  init: (storage) => {
    if (storage === null) return;
    registerStoredChips(storage);
    get().refresh(storage);
  },

  addChip: (storage, def) => {
    const reg = registerChip(def);
    if (!reg.ok) {
      return reg;
    }

    if (storage !== null) {
      const saved = saveChip(storage, def);
      if (!saved.ok) {
        return { ok: false, error: saved.error };
      }
      set((state) => ({
        chips: listChips(storage),
        version: state.version + 1,
      }));
    } else {
      set((state) => ({
        version: state.version + 1,
      }));
    }

    return { ok: true };
  },

  removeChip: (storage, id) => {
    const res = deleteChip(storage, id);
    if (res.ok) {
      get().refresh(storage);
    }
    return res;
  },
}));
