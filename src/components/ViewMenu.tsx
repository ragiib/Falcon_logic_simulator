import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { GridSize, WireStyle } from '@/lib/viewSettings';
import { usePwaInstall } from '@/lib/usePwaInstall';
import { useViewStore } from '@/store';
import { ToolbarButton } from './ToolbarButton';

const WIRE_STYLES: readonly { value: WireStyle; label: string; id: string }[] = [
  { value: 'step', label: 'Right angles', id: 'view-wire-step' },
  { value: 'curve', label: 'Curved', id: 'view-wire-curve' },
  { value: 'straight', label: 'Straight', id: 'view-wire-straight' },
];

export function ViewMenu() {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; right: number }>({ top: 48, right: 16 });
  const buttonRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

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
  const { canInstall, install } = usePwaInstall();

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setCoords({
        top: rect.bottom + 6,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (buttonRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    updatePosition();
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open]);

  const handleToggle = () => {
    if (!open) {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (rect) {
        setCoords({
          top: rect.bottom + 6,
          right: Math.max(8, window.innerWidth - rect.right),
        });
      }
    }
    setOpen((prev) => !prev);
  };

  return (
    <div ref={buttonRef} className="relative flex-none">
      <ToolbarButton
        active={open}
        onClick={handleToggle}
        aria-expanded={open}
        aria-haspopup="menu"
        title="Canvas view settings"
      >
        View
      </ToolbarButton>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="menu"
            aria-label="View settings"
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Escape') {
                setOpen(false);
              }
            }}
            style={{ top: coords.top, right: coords.right }}
            className="fixed z-50 w-60 bg-surface border border-border rounded shadow-xl p-3 flex flex-col gap-3 text-xs text-text select-none"
          >
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="view-snap-enabled" className="cursor-pointer font-medium">
                  Snap to grid
                </label>
                <input
                  id="view-snap-enabled"
                  name="snapEnabled"
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(e) => setSnapEnabled(e.target.checked)}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="view-show-grid" className="cursor-pointer font-medium">
                  Show grid dots
                </label>
                <input
                  id="view-show-grid"
                  name="showGrid"
                  type="checkbox"
                  checked={showGrid}
                  onChange={(e) => setShowGrid(e.target.checked)}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="view-minimap-open" className="cursor-pointer font-medium">
                  Minimap
                </label>
                <input
                  id="view-minimap-open"
                  name="minimapOpen"
                  type="checkbox"
                  checked={minimapOpen}
                  onChange={() => toggleMinimap()}
                  className="w-4 h-4 accent-accent cursor-pointer"
                />
              </div>
            </div>

            <div className="border-t border-border pt-2 flex items-center justify-between gap-2">
              <label htmlFor="view-grid-size" className="font-medium">
                Grid size
              </label>
              <select
                id="view-grid-size"
                name="gridSize"
                value={gridSize}
                onChange={(e) => setGridSize(Number(e.target.value) as GridSize)}
                className="px-2 py-1 rounded border border-border bg-surface-2 text-text text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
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
                <div key={option.value} className="flex items-center gap-2">
                  <input
                    id={option.id}
                    name="wireStyle"
                    type="radio"
                    value={option.value}
                    checked={wireStyle === option.value}
                    onChange={() => setWireStyle(option.value)}
                    className="accent-accent cursor-pointer"
                  />
                  <label htmlFor={option.id} className="cursor-pointer">
                    {option.label}
                  </label>
                </div>
              ))}
            </fieldset>

            <div className="border-t border-border pt-2 flex flex-col gap-1.5">
              <button
                type="button"
                onClick={resetViewSettings}
                className="w-full px-2.5 py-1.5 rounded border border-border bg-surface-2 hover:border-accent text-text text-xs font-medium cursor-pointer transition-colors"
              >
                Reset view settings
              </button>
              {canInstall && (
                <button
                  type="button"
                  onClick={() => {
                    void install();
                    setOpen(false);
                  }}
                  className="w-full px-2.5 py-1.5 rounded border border-accent bg-accent/15 hover:bg-accent/25 text-text text-xs font-medium cursor-pointer transition-colors"
                >
                  Install app
                </button>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
