import type { PhoneDrawer } from '@/lib/layout';
import { Palette } from '@/features/palette';
import { CanvasArea } from '@/features/canvas';
import { Inspector } from '@/features/inspector';
import { useUiStore } from '@/store/uiStore';
import { BottomPanel } from './BottomPanel';
import { MorePanel } from './MorePanel';
import { PhoneBottomBar } from './PhoneBottomBar';
import { PhoneTopBar } from './PhoneTopBar';
import { SimulationControls } from './SimulationControls';

const DRAWER_TITLES: Record<PhoneDrawer, string> = {
  palette: 'Parts',
  inspector: 'Inspector',
  run: 'Run',
  data: 'Data',
  more: 'More',
};

export function PhoneShell() {
  const phoneDrawer = useUiStore((state) => state.phoneDrawer);
  const setPhoneDrawer = useUiStore((state) => state.setPhoneDrawer);
  const armedPart = useUiStore((state) => state.armedPart);

  return (
    <div className="flex flex-col h-screen supports-[height:100dvh]:h-dvh w-full overflow-hidden bg-bg text-text select-none">
      <PhoneTopBar />

      <main className="flex-1 min-h-0 min-w-0 relative overflow-hidden">
        <CanvasArea />
      </main>

      {phoneDrawer !== null && (
        <section
          aria-label={DRAWER_TITLES[phoneDrawer]}
          className={`${
            phoneDrawer === 'data' ? 'h-[55dvh]' : 'h-[45dvh]'
          } flex-none flex flex-col min-h-0 bg-surface border-t border-border`}
        >
          <div className="flex items-center justify-between gap-2 pl-3 pr-1 border-b border-border flex-none select-none">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-text-muted shrink-0">
                {DRAWER_TITLES[phoneDrawer]}
              </h2>
              {phoneDrawer === 'palette' && armedPart !== null && (
                <span className="text-[11px] text-accent truncate">Tap the canvas to place</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setPhoneDrawer(null)}
              aria-label="Close panel"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-text-muted hover:text-text hover:bg-surface-2 cursor-pointer transition-colors"
            >
              ✕
            </button>
          </div>

          <div className="flex-1 min-h-0 w-full overflow-auto">
            {phoneDrawer === 'palette' && (
              <div className="w-full h-full min-h-0">
                <Palette />
              </div>
            )}
            {phoneDrawer === 'inspector' && (
              <div className="w-full h-full min-h-0">
                <Inspector />
              </div>
            )}
            {phoneDrawer === 'data' && (
              <div className="w-full h-full min-h-0">
                <BottomPanel />
              </div>
            )}
            {phoneDrawer === 'run' && (
              <div className="p-3 w-full">
                <SimulationControls wrap />
              </div>
            )}
            {phoneDrawer === 'more' && <MorePanel />}
          </div>
        </section>
      )}

      <PhoneBottomBar />
    </div>
  );
}
