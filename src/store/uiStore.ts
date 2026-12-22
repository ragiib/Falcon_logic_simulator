import { create } from 'zustand';
import { type PhoneDrawer, nextDrawer } from '@/lib/layout';
import { type TouchMode, nextArmed } from '@/lib/touchEdit';
import type { CircuitFragment } from '@/model';

export type Theme = 'dark' | 'light';
export type BottomPanelTab = 'truthTable' | 'timing';

export interface UiState {
  theme: Theme;
  paletteOpen: boolean;
  inspectorOpen: boolean;
  bottomPanelOpen: boolean;
  phoneDrawer: PhoneDrawer | null;
  armedPart: string | null;
  touchMode: TouchMode;
  pendingConnectionSource: string | null;
  warningsPanelOpen: boolean;
  libraryOpen: boolean;
  examplesOpen: boolean;
  chipDialogOpen: boolean;
  helpOpen: boolean;
  bottomPanelTab: BottomPanelTab;
  selectedIds: string[];
  selectedWireIds: string[];
  clipboard: { fragment: CircuitFragment; pasteCount: number } | null;
  toggleTheme: () => void;
  togglePalette: () => void;
  toggleInspector: () => void;
  toggleBottomPanel: () => void;
  setPhoneDrawer: (drawer: PhoneDrawer | null) => void;
  togglePhoneDrawer: (drawer: PhoneDrawer) => void;
  setArmedPart: (id: string | null) => void;
  toggleArmedPart: (id: string) => void;
  setTouchMode: (mode: TouchMode) => void;
  setPendingConnectionSource: (source: string | null) => void;
  clearTouchState: () => void;
  toggleWarningsPanel: () => void;
  closeWarningsPanel: () => void;
  openLibrary: () => void;
  closeLibrary: () => void;
  openExamples: () => void;
  closeExamples: () => void;
  openChipDialog: () => void;
  closeChipDialog: () => void;
  openHelp: () => void;
  closeHelp: () => void;
  setBottomPanelTab: (tab: BottomPanelTab) => void;
  setSelectedIds: (selectedIds: string[]) => void;
  setSelectedWireIds: (selectedWireIds: string[]) => void;
  setClipboard: (fragment: CircuitFragment | null) => void;
  incrementPasteCount: () => void;
}

export const useUiStore = create<UiState>((set) => ({
  theme: 'dark',
  paletteOpen: true,
  inspectorOpen: true,
  bottomPanelOpen: true,
  phoneDrawer: null,
  armedPart: null,
  touchMode: 'normal',
  pendingConnectionSource: null,
  warningsPanelOpen: false,
  libraryOpen: false,
  examplesOpen: false,
  chipDialogOpen: false,
  helpOpen: false,
  bottomPanelTab: 'truthTable',
  selectedIds: [],
  selectedWireIds: [],
  clipboard: null,
  toggleTheme: () => set((state) => ({ theme: state.theme === 'dark' ? 'light' : 'dark' })),
  togglePalette: () => set((state) => ({ paletteOpen: !state.paletteOpen })),
  toggleInspector: () => set((state) => ({ inspectorOpen: !state.inspectorOpen })),
  toggleBottomPanel: () => set((state) => ({ bottomPanelOpen: !state.bottomPanelOpen })),
  setPhoneDrawer: (drawer) => set({ phoneDrawer: drawer }),
  togglePhoneDrawer: (drawer) =>
    set((state) => ({ phoneDrawer: nextDrawer(state.phoneDrawer, drawer) })),
  setArmedPart: (id) =>
    set(id !== null ? { armedPart: id, pendingConnectionSource: null } : { armedPart: null }),
  toggleArmedPart: (id) =>
    set((state) => {
      const next = nextArmed(state.armedPart, id);
      return next !== null
        ? { armedPart: next, pendingConnectionSource: null }
        : { armedPart: null };
    }),
  setTouchMode: (mode) =>
    set(
      mode === 'select'
        ? { touchMode: mode, armedPart: null, pendingConnectionSource: null }
        : { touchMode: mode },
    ),
  setPendingConnectionSource: (source) =>
    set(
      source !== null
        ? { pendingConnectionSource: source, armedPart: null }
        : { pendingConnectionSource: null },
    ),
  clearTouchState: () =>
    set({
      armedPart: null,
      touchMode: 'normal',
      pendingConnectionSource: null,
    }),
  toggleWarningsPanel: () => set((state) => ({ warningsPanelOpen: !state.warningsPanelOpen })),
  closeWarningsPanel: () => set({ warningsPanelOpen: false }),
  openLibrary: () => set({ libraryOpen: true }),
  closeLibrary: () => set({ libraryOpen: false }),
  openExamples: () => set({ examplesOpen: true }),
  closeExamples: () => set({ examplesOpen: false }),
  openChipDialog: () => set({ chipDialogOpen: true }),
  closeChipDialog: () => set({ chipDialogOpen: false }),
  openHelp: () => set({ helpOpen: true }),
  closeHelp: () => set({ helpOpen: false }),
  setBottomPanelTab: (tab) => set({ bottomPanelTab: tab }),
  setSelectedIds: (selectedIds) => set({ selectedIds }),
  setSelectedWireIds: (selectedWireIds) => set({ selectedWireIds }),
  setClipboard: (fragment) => set({ clipboard: fragment ? { fragment, pasteCount: 0 } : null }),
  incrementPasteCount: () =>
    set((state) => ({
      clipboard: state.clipboard
        ? { ...state.clipboard, pasteCount: state.clipboard.pasteCount + 1 }
        : null,
    })),
}));
