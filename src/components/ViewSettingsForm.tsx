import type { GridSize, WireStyle } from '@/lib/viewSettings';
import { useViewStore } from '@/store/viewStore';

const WIRE_STYLES: readonly { value: WireStyle; label: string; id: string }[] = [
  { value: 'step', label: 'Right angles', id: 'view-wire-step' },
  { value: 'curve', label: 'Curved', id: 'view-wire-curve' },
  { value: 'straight', label: 'Straight', id: 'view-wire-straight' },
];

export interface ViewSettingsFormProps {
  touchFriendly?: boolean;
}

export function ViewSettingsForm({ touchFriendly = false }: ViewSettingsFormProps) {
  const snapEnabled = useViewStore((state) => state.snapEnabled);
  const gridSize = useViewStore((state) => state.gridSize);
  const showGrid = useViewStore((state) => state.showGrid);
  const wireStyle = useViewStore((state) => state.wireStyle);
  const minimapOpen = useViewStore((state) => state.minimapOpen);

  const setSnapEnabled = useViewStore((state) => state.setSnapEnabled);
  const setGridSize = useViewStore((state) => state.setGridSize);
  const setShowGrid = useViewStore((state) => state.setShowGrid);
  const setWireStyle = useViewStore((state) => state.setWireStyle);
  const toggleMinimap = useViewStore((state) => state.toggleMinimap);
  const resetViewSettings = useViewStore((state) => state.resetViewSettings);

  const rowClass = touchFriendly
    ? 'flex items-center justify-between gap-2 min-h-11'
    : 'flex items-center justify-between gap-2';
  const radioRowClass = touchFriendly
    ? 'flex items-center gap-2.5 min-h-10'
    : 'flex items-center gap-2';
  const buttonClass = touchFriendly
    ? 'w-full min-h-11 px-3 py-2 rounded border border-border bg-surface-2 hover:border-accent text-text text-xs font-medium cursor-pointer transition-colors'
    : 'w-full px-2.5 py-1.5 rounded border border-border bg-surface-2 hover:border-accent text-text text-xs font-medium cursor-pointer transition-colors';

  return (
    <div className="flex flex-col gap-3 text-xs text-text">
      <div className="flex flex-col gap-2">
        <div className={rowClass}>
          <label htmlFor="view-snap-enabled" className="cursor-pointer font-medium flex-1">
            Snap to grid
          </label>
          <input
            id="view-snap-enabled"
            name="snapEnabled"
            type="checkbox"
            checked={snapEnabled}
            onChange={(e) => setSnapEnabled(e.target.checked)}
            className={`${touchFriendly ? 'w-5 h-5' : 'w-4 h-4'} accent-accent cursor-pointer`}
          />
        </div>

        <div className={rowClass}>
          <label htmlFor="view-show-grid" className="cursor-pointer font-medium flex-1">
            Show grid dots
          </label>
          <input
            id="view-show-grid"
            name="showGrid"
            type="checkbox"
            checked={showGrid}
            onChange={(e) => setShowGrid(e.target.checked)}
            className={`${touchFriendly ? 'w-5 h-5' : 'w-4 h-4'} accent-accent cursor-pointer`}
          />
        </div>

        <div className={rowClass}>
          <label htmlFor="view-minimap-open" className="cursor-pointer font-medium flex-1">
            Minimap
          </label>
          <input
            id="view-minimap-open"
            name="minimapOpen"
            type="checkbox"
            checked={minimapOpen}
            onChange={() => toggleMinimap()}
            className={`${touchFriendly ? 'w-5 h-5' : 'w-4 h-4'} accent-accent cursor-pointer`}
          />
        </div>
      </div>

      <div className={`border-t border-border pt-2 ${rowClass}`}>
        <label htmlFor="view-grid-size" className="font-medium">
          Grid size
        </label>
        <select
          id="view-grid-size"
          name="gridSize"
          value={gridSize}
          onChange={(e) => setGridSize(Number(e.target.value) as GridSize)}
          className={`px-2 ${touchFriendly ? 'py-2 min-h-11' : 'py-1'} rounded border border-border bg-surface-2 text-text text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent`}
        >
          <option value={8}>8 px</option>
          <option value={16}>16 px</option>
          <option value={32}>32 px</option>
        </select>
      </div>

      <fieldset className="border-t border-border pt-2 flex flex-col gap-1.5">
        <legend className="text-[10px] font-semibold uppercase tracking-wider text-text-muted pb-1">
          Wire style
        </legend>
        {WIRE_STYLES.map((option) => (
          <div key={option.value} className={radioRowClass}>
            <input
              id={option.id}
              name="wireStyle"
              type="radio"
              value={option.value}
              checked={wireStyle === option.value}
              onChange={() => setWireStyle(option.value)}
              className={`${touchFriendly ? 'w-4 h-4' : ''} accent-accent cursor-pointer`}
            />
            <label htmlFor={option.id} className="cursor-pointer flex-1">
              {option.label}
            </label>
          </div>
        ))}
      </fieldset>

      <div className="border-t border-border pt-2">
        <button type="button" onClick={resetViewSettings} className={buttonClass}>
          Reset view settings
        </button>
      </div>
    </div>
  );
}
