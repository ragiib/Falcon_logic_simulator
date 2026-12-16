import { Toasts } from './Toasts';
import { Toolbar } from './Toolbar';
import { BottomPanel } from './BottomPanel';
import { Palette } from '@/features/palette';
import {
  CanvasArea,
  useClockDriver,
  useSimulationSync,
  useUndoShortcuts,
  useViewSettingsInit,
} from '@/features/canvas';
import { Inspector } from '@/features/inspector';
import { LibraryDialog, useAutosave, useSaveShortcut } from '@/features/library';
import { ExamplesDialog } from '@/features/examples';
import { SaveChipDialog, useChipsInit } from '@/features/chips';
import { ShortcutsDialog, useHelpShortcut } from '@/features/help';
import { useTimingRecorder } from '@/features/timing';
import { useUiStore } from '@/store';

export function AppShell() {
  useChipsInit();
  useViewSettingsInit();
  useSaveShortcut();
  useUndoShortcuts();
  useHelpShortcut();
  useAutosave();
  useSimulationSync();
  useClockDriver();
  useTimingRecorder();

  const paletteOpen = useUiStore((state) => state.paletteOpen);
  const inspectorOpen = useUiStore((state) => state.inspectorOpen);
  const bottomPanelOpen = useUiStore((state) => state.bottomPanelOpen);
  const chipDialogOpen = useUiStore((state) => state.chipDialogOpen);
  const helpOpen = useUiStore((state) => state.helpOpen);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-bg text-text select-none">
      <Toolbar />
      <div className="flex flex-1 min-h-0 min-w-0 overflow-hidden">
        {paletteOpen && (
          <aside
            aria-label="Components Palette"
            className="w-60 flex-none h-full border-r border-border bg-surface min-h-0 overflow-hidden"
          >
            <Palette />
          </aside>
        )}
        <main className="flex flex-col flex-1 min-h-0 min-w-0 h-full overflow-hidden">
          <div className="flex-1 min-h-0 min-w-0 relative overflow-hidden">
            <CanvasArea />
          </div>
          {bottomPanelOpen && (
            <section
              aria-label="Bottom Panel"
              className="h-56 flex-none border-t border-border bg-surface min-h-0 overflow-hidden"
            >
              <BottomPanel />
            </section>
          )}
        </main>
        {inspectorOpen && (
          <aside
            aria-label="Inspector"
            className="w-72 flex-none h-full border-l border-border bg-surface min-h-0 overflow-hidden"
          >
            <Inspector />
          </aside>
        )}
      </div>

      <LibraryDialog />
      <ExamplesDialog />
      {chipDialogOpen && <SaveChipDialog />}
      {helpOpen && <ShortcutsDialog />}
      <Toasts />
    </div>
  );
}
