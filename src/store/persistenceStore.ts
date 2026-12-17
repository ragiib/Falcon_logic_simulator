import { create } from 'zustand';
import {
  CURRENT_SCHEMA_VERSION,
  type Circuit,
  deserializeCircuit,
  getExample,
  serializeCircuit,
} from '@/model';
import {
  type StorageLike,
  type StorageResult,
  getBrowserStorage,
  listCircuits,
  loadAutosave,
  loadCircuit,
  saveCircuit,
} from './circuitLibrary';
import { useChipStore } from './chipStore';
import { useCircuitStore } from './circuitStore';
import { useSimStore } from './simStore';

function syncChipsFromCircuit(circuit: Circuit, storage: StorageLike | null): void {
  try {
    const chipStore = useChipStore.getState();
    if (storage !== null) {
      chipStore.refresh(storage);
    }
    if (circuit.chips && circuit.chips.length > 0) {
      const existingIds = new Set(useChipStore.getState().chips.map((c) => c.id));
      for (const chip of circuit.chips) {
        if (!existingIds.has(chip.id)) {
          chipStore.addChip(storage, chip);
          existingIds.add(chip.id);
        }
      }
    }
    if (storage !== null) {
      chipStore.refresh(storage);
    }
  } catch {
    // Ignore storage or chip registry errors
  }
}

export interface PersistenceState {
  currentLibraryId: string | null;
  savedSnapshot: string | null;
  isDirty: () => boolean;
  saveCurrent: (storage: StorageLike) => StorageResult<{ id: string }>;
  openFromLibrary: (storage: StorageLike, id: string) => StorageResult<{ warnings: string[] }>;
  importFromText: (text: string) => { ok: true; warnings: string[] } | { ok: false; error: string };
  loadExample: (id: string) => { ok: true } | { ok: false; error: string };
  startNew: () => void;
  restoreFromAutosave: (storage: StorageLike) => { restored: boolean; warnings: string[] };
  forgetLibraryEntry: (id: string) => void;
  markSavedAfterRename: () => void;
}

export const usePersistenceStore = create<PersistenceState>((set, get) => ({
  currentLibraryId: null,
  savedSnapshot: null,

  isDirty: () => {
    const { savedSnapshot } = get();
    const circuit = useCircuitStore.getState().circuit;
    if (savedSnapshot === null) {
      return circuit.components.length > 0;
    }
    return serializeCircuit(circuit) !== savedSnapshot;
  },

  saveCurrent: (storage) => {
    const circuit = useCircuitStore.getState().circuit;
    const { currentLibraryId } = get();
    const res = saveCircuit(storage, circuit, currentLibraryId ?? undefined);
    if (res.ok) {
      set({
        currentLibraryId: res.id,
        savedSnapshot: serializeCircuit(circuit),
      });
    }
    return res;
  },

  openFromLibrary: (storage, id) => {
    const res = loadCircuit(storage, id);
    if (!res.ok) {
      return res;
    }
    useCircuitStore.getState().replaceCircuit(res.circuit);
    set({
      currentLibraryId: id,
      savedSnapshot: serializeCircuit(res.circuit),
    });
    useSimStore.getState().resetSimulation(res.circuit);
    syncChipsFromCircuit(res.circuit, storage);
    return { ok: true, warnings: res.warnings };
  },

  importFromText: (text) => {
    const res = deserializeCircuit(text);
    if (!res.ok) {
      return { ok: false, error: res.error };
    }
    useCircuitStore.getState().replaceCircuit(res.circuit);
    set({
      currentLibraryId: null,
      savedSnapshot: null,
    });
    useSimStore.getState().resetSimulation(res.circuit);
    syncChipsFromCircuit(res.circuit, getBrowserStorage());
    return { ok: true, warnings: res.warnings };
  },

  loadExample: (id) => {
    const example = getExample(id);
    if (!example) {
      return { ok: false, error: 'Example not found' };
    }
    const cloned = JSON.parse(JSON.stringify(example.circuit)) as Circuit;
    useCircuitStore.getState().replaceCircuit(cloned);
    set({
      currentLibraryId: null,
      savedSnapshot: null,
    });
    useSimStore.getState().resetSimulation(cloned);
    return { ok: true };
  },

  startNew: () => {
    const emptyCircuit: Circuit = {
      version: CURRENT_SCHEMA_VERSION,
      name: 'Untitled circuit',
      components: [],
      wires: [],
    };
    useCircuitStore.getState().replaceCircuit(emptyCircuit);
    set({
      currentLibraryId: null,
      savedSnapshot: null,
    });
    useSimStore.getState().resetSimulation(emptyCircuit);
  },

  restoreFromAutosave: (storage) => {
    const res = loadAutosave(storage);
    if (res.ok && res.circuit.components.length > 0) {
      const restoredSnapshot = serializeCircuit(res.circuit);
      let matchedId: string | null = null;
      let matchedSnapshot: string | null = null;

      try {
        const entries = listCircuits(storage);
        for (const entry of entries) {
          const loaded = loadCircuit(storage, entry.id);
          if (loaded.ok && serializeCircuit(loaded.circuit) === restoredSnapshot) {
            matchedId = entry.id;
            matchedSnapshot = restoredSnapshot;
            break;
          }
        }
      } catch {
        matchedId = null;
        matchedSnapshot = null;
      }

      useCircuitStore.getState().replaceCircuit(res.circuit);
      useSimStore.getState().resetSimulation(res.circuit);
      set({
        currentLibraryId: matchedId,
        savedSnapshot: matchedSnapshot,
      });
      syncChipsFromCircuit(res.circuit, storage);
      return { restored: true, warnings: res.warnings };
    }
    return { restored: false, warnings: [] };
  },

  forgetLibraryEntry: (id) => {
    if (id === get().currentLibraryId) {
      set({
        currentLibraryId: null,
        savedSnapshot: null,
      });
    }
  },

  markSavedAfterRename: () => {
    if (get().currentLibraryId === null) {
      return;
    }
    const circuit = useCircuitStore.getState().circuit;
    set({
      savedSnapshot: serializeCircuit(circuit),
    });
  },
}));
