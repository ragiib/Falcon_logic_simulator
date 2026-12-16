import { create } from 'zustand';
import type { Circuit, CircuitComponent, CircuitFragment, PinRef } from '@/model';
import {
  CURRENT_SCHEMA_VERSION,
  MAX_NAME_LENGTH,
  extractFragment,
  getTemplate,
  instantiateFragment,
  setComponentLabel as setModelLabel,
  setComponentParam as setModelParam,
  templateOffsetFor,
  toggleClocks,
  validateConnection,
} from '@/model';
import type { ParamValue } from '@/engine';
import { getDefaultParams, getComponentDefinition, hasComponent } from '@/engine';
import { createId } from '@/lib/ids';
import { useUiStore } from '@/store/uiStore';
import { useTruthTableStore } from '@/store/truthTableStore';
import { useTimingStore } from '@/store/timingStore';
import { useHistoryStore } from '@/store/historyStore';

export interface CircuitState {
  circuit: Circuit;
  addComponent: (type: string, position: { x: number; y: number }) => string | null;
  setPositions: (positions: Record<string, { x: number; y: number }>) => void;
  beginMove: () => void;
  cancelMoveIfUnchanged: () => void;
  removeComponents: (ids: readonly string[]) => void;
  removeSelection: (componentIds: readonly string[], wireIds: readonly string[]) => void;
  addWire: (
    from: PinRef,
    to: PinRef,
  ) => { ok: true; wireId: string } | { ok: false; reason: string };
  removeWires: (ids: readonly string[]) => void;
  setComponentParam: (componentId: string, paramId: string, value: ParamValue) => void;
  setComponentLabel: (componentId: string, label: string) => void;
  toggleInputSwitch: (componentId: string) => void;
  toggleClock: (componentId: string) => void;
  toggleAllClocks: () => void;
  replaceCircuit: (circuit: Circuit) => void;
  setCircuitSilently: (circuit: Circuit) => void;
  setCircuitName: (name: string) => void;
  insertFragment: (fragment: CircuitFragment, offset: { x: number; y: number }) => string[];
  insertTemplate: (templateId: string, target: { x: number; y: number }) => string[];
  duplicateComponents: (ids: readonly string[]) => string[];
  resetCircuit: () => void;
}

const initialCircuit: Circuit = {
  version: CURRENT_SCHEMA_VERSION,
  name: 'Untitled circuit',
  components: [],
  wires: [],
};

export const useCircuitStore = create<CircuitState>((set, get) => {
  const applyChange = (nextCircuit: Circuit, coalesceKey?: string) => {
    const prevCircuit = get().circuit;
    if (nextCircuit === prevCircuit) return;
    useHistoryStore.getState().record(prevCircuit, coalesceKey);
    set({ circuit: nextCircuit });
  };

  return {
    circuit: initialCircuit,

    addComponent: (type, position) => {
      if (!hasComponent(type)) {
        return null;
      }
      const definition = getComponentDefinition(type);
      if (!definition) {
        return null;
      }
      const id = createId('c');
      const newComponent: CircuitComponent = {
        id,
        type,
        position,
        params: getDefaultParams(definition),
      };
      const prev = get().circuit;
      applyChange({
        ...prev,
        components: [...prev.components, newComponent],
      });
      return id;
    },

    setPositions: (positions) => {
      set((state) => {
        let changed = false;
        const nextComponents = state.circuit.components.map((comp) => {
          const newPos = positions[comp.id];
          if (newPos && (newPos.x !== comp.position.x || newPos.y !== comp.position.y)) {
            changed = true;
            return { ...comp, position: newPos };
          }
          return comp;
        });
        if (!changed) {
          return state;
        }
        return {
          circuit: {
            ...state.circuit,
            components: nextComponents,
          },
        };
      });
    },

    beginMove: () => {
      useHistoryStore.getState().record(get().circuit);
    },

    cancelMoveIfUnchanged: () => {
      useHistoryStore.getState().popLastIfUnchanged(get().circuit);
    },

    removeComponents: (ids) => {
      const removeSet = new Set(ids);
      if (removeSet.size === 0) return;

      const prev = get().circuit;
      const nextComponents = prev.components.filter((comp) => !removeSet.has(comp.id));
      const nextWires = prev.wires.filter(
        (w) => !removeSet.has(w.from.componentId) && !removeSet.has(w.to.componentId),
      );
      if (
        nextComponents.length === prev.components.length &&
        nextWires.length === prev.wires.length
      ) {
        return;
      }

      applyChange({
        ...prev,
        components: nextComponents,
        wires: nextWires,
      });

      const currentSelectedIds = useUiStore.getState().selectedIds;
      const prunedSelectedIds = currentSelectedIds.filter((id) => !removeSet.has(id));
      if (prunedSelectedIds.length !== currentSelectedIds.length) {
        useUiStore.getState().setSelectedIds(prunedSelectedIds);
      }

      const remainingWires = new Set(nextWires.map((w) => w.id));
      const currentSelectedWires = useUiStore.getState().selectedWireIds;
      const prunedWires = currentSelectedWires.filter((id) => remainingWires.has(id));
      if (prunedWires.length !== currentSelectedWires.length) {
        useUiStore.getState().setSelectedWireIds(prunedWires);
      }
    },

    removeSelection: (componentIds, wireIds) => {
      const removeCompSet = new Set(componentIds);
      const removeWireSet = new Set(wireIds);
      if (removeCompSet.size === 0 && removeWireSet.size === 0) return;

      const prev = get().circuit;
      const nextComponents = prev.components.filter((comp) => !removeCompSet.has(comp.id));
      const nextWires = prev.wires.filter(
        (w) =>
          !removeWireSet.has(w.id) &&
          !removeCompSet.has(w.from.componentId) &&
          !removeCompSet.has(w.to.componentId),
      );

      if (
        nextComponents.length === prev.components.length &&
        nextWires.length === prev.wires.length
      ) {
        return;
      }

      applyChange({
        ...prev,
        components: nextComponents,
        wires: nextWires,
      });

      if (nextComponents.length !== prev.components.length) {
        const currentSelectedIds = useUiStore.getState().selectedIds;
        const prunedSelectedIds = currentSelectedIds.filter((id) => !removeCompSet.has(id));
        if (prunedSelectedIds.length !== currentSelectedIds.length) {
          useUiStore.getState().setSelectedIds(prunedSelectedIds);
        }
      }

      const remainingWires = new Set(nextWires.map((w) => w.id));
      const currentSelectedWires = useUiStore.getState().selectedWireIds;
      const prunedWires = currentSelectedWires.filter((id) => remainingWires.has(id));
      if (prunedWires.length !== currentSelectedWires.length) {
        useUiStore.getState().setSelectedWireIds(prunedWires);
      }
    },

    addWire: (from, to) => {
      const currentCircuit = get().circuit;
      const check = validateConnection(currentCircuit, from, to);
      if (!check.ok) {
        return { ok: false, reason: check.reason };
      }
      const wireId = createId('w');
      applyChange({
        ...currentCircuit,
        wires: [...currentCircuit.wires, { id: wireId, from, to }],
      });
      return { ok: true, wireId };
    },

    removeWires: (ids) => {
      const removeSet = new Set(ids);
      if (removeSet.size === 0) return;

      const prev = get().circuit;
      const nextWires = prev.wires.filter((w) => !removeSet.has(w.id));
      if (nextWires.length === prev.wires.length) {
        return;
      }

      applyChange({
        ...prev,
        wires: nextWires,
      });

      const currentSelected = useUiStore.getState().selectedWireIds;
      const pruned = currentSelected.filter((id) => !removeSet.has(id));
      if (pruned.length !== currentSelected.length) {
        useUiStore.getState().setSelectedWireIds(pruned);
      }
    },

    setComponentParam: (componentId, paramId, value) => {
      const prev = get().circuit;
      const prevWires = prev.wires;
      const nextCircuit = setModelParam(prev, componentId, paramId, value);
      if (nextCircuit === prev) return;

      applyChange(nextCircuit, `param:${componentId}:${paramId}`);

      if (nextCircuit.wires.length !== prevWires.length) {
        const remainingWireIds = new Set(nextCircuit.wires.map((w) => w.id));
        const currentSelected = useUiStore.getState().selectedWireIds;
        const pruned = currentSelected.filter((id) => remainingWireIds.has(id));
        if (pruned.length !== currentSelected.length) {
          useUiStore.getState().setSelectedWireIds(pruned);
        }
      }
    },

    setComponentLabel: (componentId, label) => {
      const prev = get().circuit;
      const nextCircuit = setModelLabel(prev, componentId, label);
      if (nextCircuit !== prev) {
        applyChange(nextCircuit, `label:${componentId}`);
      }
    },

    toggleInputSwitch: (componentId) => {
      const prev = get().circuit;
      const comp = prev.components.find((c) => c.id === componentId);
      if (!comp || comp.type !== 'inputSwitch') return;
      const currentVal = comp.params['value'] === true;
      const nextCircuit = setModelParam(prev, componentId, 'value', !currentVal);
      applyChange(nextCircuit);
    },

    toggleClock: (componentId) => {
      const prev = get().circuit;
      const comp = prev.components.find((c) => c.id === componentId);
      if (!comp || comp.type !== 'clock') return;
      const currentVal = comp.params['value'] === true;
      const nextCircuit = setModelParam(prev, componentId, 'value', !currentVal);
      applyChange(nextCircuit);
    },

    toggleAllClocks: () => {
      const nextCircuit = toggleClocks(get().circuit);
      if (nextCircuit !== get().circuit) {
        set({ circuit: nextCircuit });
      }
    },

    replaceCircuit: (circuit) => {
      set({ circuit });
      useUiStore.getState().setSelectedIds([]);
      useUiStore.getState().setSelectedWireIds([]);
      useTruthTableStore.getState().clear();
      try {
        useTimingStore.getState().reset();
      } catch {
        // ignore
      }
      try {
        useHistoryStore.getState().clear();
      } catch {
        // ignore
      }
    },

    setCircuitSilently: (circuit) => {
      set({ circuit });
    },

    setCircuitName: (name) => {
      const trimmed = name.trim().slice(0, MAX_NAME_LENGTH);
      const nextName = trimmed.length > 0 ? trimmed : 'Untitled circuit';
      const prev = get().circuit;
      if (nextName === prev.name) return;
      applyChange({
        ...prev,
        name: nextName,
      });
    },

    insertFragment: (fragment, offset) => {
      const instantiated = instantiateFragment(fragment, offset, createId);
      if (instantiated.components.length === 0 && instantiated.wires.length === 0) {
        return [];
      }
      const prev = get().circuit;
      applyChange({
        ...prev,
        components: [...prev.components, ...instantiated.components],
        wires: [...prev.wires, ...instantiated.wires],
      });
      return instantiated.components.map((c) => c.id);
    },

    insertTemplate: (templateId, target) => {
      const template = getTemplate(templateId);
      if (!template) {
        return [];
      }
      const offset = templateOffsetFor(template.fragment, target);
      return get().insertFragment(template.fragment, offset);
    },

    duplicateComponents: (ids) => {
      if (ids.length === 0) return [];
      const currentCircuit = get().circuit;
      const fragment = extractFragment(currentCircuit, ids);
      if (fragment.components.length === 0) return [];
      return get().insertFragment(fragment, { x: 32, y: 32 });
    },

    resetCircuit: () => {
      set({
        circuit: {
          version: CURRENT_SCHEMA_VERSION,
          name: 'Untitled circuit',
          components: [],
          wires: [],
        },
      });
      try {
        useHistoryStore.getState().clear();
      } catch {
        // ignore
      }
    },
  };
});
