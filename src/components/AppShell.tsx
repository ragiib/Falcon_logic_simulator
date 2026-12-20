import { useEffect } from 'react';
import { isDesktopSiteOnPhone } from '@/lib/layout';
import { useIsPhoneLayout } from '@/lib/useIsPhoneLayout';
import { Toasts } from './Toasts';
import { Toolbar } from './Toolbar';
import { BottomPanel } from './BottomPanel';
import { PhoneShell } from './PhoneShell';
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
import { useToastStore } from '@/store/toastStore';
import { useUiStore } from '@/store';

let desktopSiteTipChecked = false;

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

  useEffect(() => {
    if (desktopSiteTipChecked) return;
    desktopSiteTipChecked = true;
    try {
      if (
        isDesktopSiteOnPhone({
          innerWidth: window.innerWidth,
          screenWidth: window.screen.width,
          coarse: window.matchMedia('(pointer: coarse)').matches,
        })
      ) {
        useToastStore
          .getState()
          .pushToast(
            'info',
            'Tip: turn off "Desktop site" in your browser menu for a better phone layout.',
          );
      }
    } catch {
      // Ignore unavailable browser APIs.
    }
  }, []);

  const isPhone = useIsPhoneLayout();
  const paletteOpen = useUiStore((state) => state.paletteOpen);
  const inspectorOpen = useUiStore((state) => state.inspectorOpen);
  const bottomPanelOpen = useUiStore((state) => state.bottomPanelOpen);
  const chipDialogOpen = useUiStore((state) => state.chipDialogOpen);
  const helpOpen = useUiStore((state) => state.helpOpen);

  return (
    <>
      {isPhone ? (
        <PhoneShell />
      ) : (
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
        </div>
      )}

      <LibraryDialog />
      <ExamplesDialog />
      {chipDialogOpen && <SaveChipDialog />}
      {helpOpen && <ShortcutsDialog />}
      <Toasts />
    </>
  );
}
