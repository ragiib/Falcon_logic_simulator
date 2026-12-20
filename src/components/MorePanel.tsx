import { usePwaInstall } from '@/lib/usePwaInstall';
import { useCircuitWarnings } from '@/features/canvas';
import { useSimStore } from '@/store/simStore';
import { useUiStore } from '@/store/uiStore';
import { ViewSettingsForm } from './ViewSettingsForm';

export function MorePanel() {
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const toggleWarningsPanel = useUiStore((state) => state.toggleWarningsPanel);
  const setPhoneDrawer = useUiStore((state) => state.setPhoneDrawer);

  const { pinWarnings } = useCircuitWarnings();
  const compiled = useSimStore((state) => state.compiled);
  const totalWarnings = pinWarnings.length + (compiled?.issues.length ?? 0);

  const { canInstall, install } = usePwaInstall();

  return (
    <div className="flex flex-col gap-3 p-3 text-xs text-text">
      <ViewSettingsForm touchFriendly />

      <div className="border-t border-border pt-3 flex flex-col gap-2">
        <button
          type="button"
          onClick={() => {
            setPhoneDrawer(null);
            toggleWarningsPanel();
          }}
          className="w-full min-h-11 px-3 py-2 rounded border border-border bg-surface-2 hover:border-accent text-text text-xs font-medium flex items-center justify-between cursor-pointer transition-colors"
        >
          <span>Warnings</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
              totalWarnings > 0
                ? 'bg-warning/20 text-warning border border-warning/40'
                : 'bg-surface text-text-muted border border-border'
            }`}
          >
            {totalWarnings}
          </span>
        </button>

        <button
          type="button"
          onClick={toggleTheme}
          className="w-full min-h-11 px-3 py-2 rounded border border-border bg-surface-2 hover:border-accent text-text text-xs font-medium flex items-center justify-between cursor-pointer transition-colors"
        >
          <span>Theme</span>
          <span className="text-text-muted">{theme === 'dark' ? 'Dark' : 'Light'}</span>
        </button>

        {canInstall && (
          <button
            type="button"
            onClick={() => void install()}
            className="w-full min-h-11 px-3 py-2 rounded border border-accent bg-accent/15 hover:bg-accent/25 text-text text-xs font-medium cursor-pointer transition-colors"
          >
            Install app
          </button>
        )}
      </div>

      <div className="border-t border-border pt-3 flex flex-col gap-1 text-text-muted">
        <div className="font-semibold text-text">Falcon Logic Simulator</div>
        <p className="text-[11px] leading-snug">
          Tap Run to start the simulation, Parts to add components.
        </p>
      </div>
    </div>
  );
}
