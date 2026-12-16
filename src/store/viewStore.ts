import { create } from 'zustand';
import {
  DEFAULT_VIEW_SETTINGS,
  type GridSize,
  VIEW_SETTINGS_KEY,
  type ViewSettings,
  type WireStyle,
  isValidGridSize,
  isValidWireStyle,
  parseViewSettings,
  serializeViewSettings,
} from '@/lib/viewSettings';
import { type StorageLike, getBrowserStorage } from '@/store/circuitLibrary';

export interface ViewStoreState extends ViewSettings {
  setSnapEnabled: (enabled: boolean) => void;
  setGridSize: (size: GridSize) => void;
  setShowGrid: (show: boolean) => void;
  setWireStyle: (style: WireStyle) => void;
  toggleMinimap: () => void;
  resetViewSettings: () => void;
  hydrate: (storage: StorageLike | null) => void;
}

export function persistViewSettings(storage: StorageLike | null, settings: ViewSettings): void {
  if (!storage) return;
  try {
    storage.setItem(VIEW_SETTINGS_KEY, serializeViewSettings(settings));
  } catch {
    // Ignore storage errors so UI state updates never block
  }
}

function extractSettings(state: ViewSettings): ViewSettings {
  return {
    snapEnabled: state.snapEnabled,
    gridSize: state.gridSize,
    showGrid: state.showGrid,
    wireStyle: state.wireStyle,
    minimapOpen: state.minimapOpen,
  };
}

export const useViewStore = create<ViewStoreState>((set, get) => ({
  ...DEFAULT_VIEW_SETTINGS,

  setSnapEnabled: (enabled) => {
    if (typeof enabled !== 'boolean') return;
    set({ snapEnabled: enabled });
    persistViewSettings(getBrowserStorage(), extractSettings(get()));
  },

  setGridSize: (size) => {
    if (!isValidGridSize(size)) return;
    set({ gridSize: size });
    persistViewSettings(getBrowserStorage(), extractSettings(get()));
  },

  setShowGrid: (show) => {
    if (typeof show !== 'boolean') return;
    set({ showGrid: show });
    persistViewSettings(getBrowserStorage(), extractSettings(get()));
  },

  setWireStyle: (style) => {
    if (!isValidWireStyle(style)) return;
    set({ wireStyle: style });
    persistViewSettings(getBrowserStorage(), extractSettings(get()));
  },

  toggleMinimap: () => {
    set((state) => ({ minimapOpen: !state.minimapOpen }));
    persistViewSettings(getBrowserStorage(), extractSettings(get()));
  },

  resetViewSettings: () => {
    set({ ...DEFAULT_VIEW_SETTINGS });
    persistViewSettings(getBrowserStorage(), { ...DEFAULT_VIEW_SETTINGS });
  },

  hydrate: (storage) => {
    const settings = parseViewSettings(storage?.getItem(VIEW_SETTINGS_KEY) ?? null);
    set(settings);
  },
}));
