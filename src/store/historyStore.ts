import { create } from 'zustand';
import type { Circuit } from '@/model';
import { useCircuitStore } from '@/store/circuitStore';
import { useUiStore } from '@/store/uiStore';

export const MAX_HISTORY = 100;
const COALESCE_WINDOW_MS = 800;

export interface HistoryState {
  past: Circuit[];
  future: Circuit[];
  lastKey: string | null;
  lastAt: number;

  record: (circuit: Circuit, coalesceKey?: string, now?: number) => void;
  undo: () => void;
  redo: () => void;
  popLastIfUnchanged: (currentCircuit: Circuit) => void;
  clear: () => void;
}

export const selectCanUndo = (s: HistoryState): boolean => s.past.length > 0;
export const selectCanRedo = (s: HistoryState): boolean => s.future.length > 0;

function pruneSelectionForCircuit(circuit: Circuit): void {
  const compIds = new Set(circuit.components.map((c) => c.id));
  const wireIds = new Set(circuit.wires.map((w) => w.id));

  const ui = useUiStore.getState();
  const nextSelectedIds = ui.selectedIds.filter((id) => compIds.has(id));
  if (nextSelectedIds.length !== ui.selectedIds.length) {
    ui.setSelectedIds(nextSelectedIds);
  }

  const nextSelectedWireIds = ui.selectedWireIds.filter((id) => wireIds.has(id));
  if (nextSelectedWireIds.length !== ui.selectedWireIds.length) {
    ui.setSelectedWireIds(nextSelectedWireIds);
  }
}

function positionsAndStructureUnchanged(prev: Circuit, curr: Circuit): boolean {
  if (prev === curr) return true;
  if (prev.wires !== curr.wires) return false;
  if (prev.components.length !== curr.components.length) return false;
  if (prev.components === curr.components) return true;

  for (let i = 0; i < prev.components.length; i++) {
    const a = prev.components[i]!;
    const b = curr.components[i]!;
    if (
      a.id !== b.id ||
      a.type !== b.type ||
      a.params !== b.params ||
      a.label !== b.label ||
      a.position.x !== b.position.x ||
      a.position.y !== b.position.y
    ) {
      return false;
    }
  }
  return true;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  past: [],
  future: [],
  lastKey: null,
  lastAt: 0,

  record: (circuit, coalesceKey, now = Date.now()) => {
    const state = get();
    const lastPast = state.past[state.past.length - 1];
    if (lastPast === circuit) {
      return;
    }

    if (
      coalesceKey &&
      coalesceKey.length > 0 &&
      coalesceKey === state.lastKey &&
      now - state.lastAt <= COALESCE_WINDOW_MS
    ) {
      if (state.future.length > 0) {
        set({ future: [] });
      }
      return;
    }

    const nextPast = [...state.past, circuit];
    const trimmedPast =
      nextPast.length > MAX_HISTORY ? nextPast.slice(nextPast.length - MAX_HISTORY) : nextPast;

    set({
      past: trimmedPast,
      future: [],
      lastKey: coalesceKey && coalesceKey.length > 0 ? coalesceKey : null,
      lastAt: coalesceKey && coalesceKey.length > 0 ? now : 0,
    });
  },

  undo: () => {
    const { past, future } = get();
    if (past.length === 0) return;

    const previous = past[past.length - 1]!;
    const current = useCircuitStore.getState().circuit;

    set({
      past: past.slice(0, -1),
      future: [...future, current],
      lastKey: null,
      lastAt: 0,
    });

    useCircuitStore.getState().setCircuitSilently(previous);
    pruneSelectionForCircuit(previous);
  },

  redo: () => {
    const { past, future } = get();
    if (future.length === 0) return;

    const next = future[future.length - 1]!;
    const current = useCircuitStore.getState().circuit;
    const nextPast = [...past, current];
    const trimmedPast =
      nextPast.length > MAX_HISTORY ? nextPast.slice(nextPast.length - MAX_HISTORY) : nextPast;

    set({
      past: trimmedPast,
      future: future.slice(0, -1),
      lastKey: null,
      lastAt: 0,
    });

    useCircuitStore.getState().setCircuitSilently(next);
    pruneSelectionForCircuit(next);
  },

  popLastIfUnchanged: (currentCircuit) => {
    const { past } = get();
    if (past.length === 0) return;
    const last = past[past.length - 1]!;
    if (positionsAndStructureUnchanged(last, currentCircuit)) {
      set({ past: past.slice(0, -1), lastKey: null, lastAt: 0 });
    }
  },

  clear: () => {
    set({
      past: [],
      future: [],
      lastKey: null,
      lastAt: 0,
    });
  },
}));
