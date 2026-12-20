import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clampPopoverLeft } from '@/lib/layout';
import { usePwaInstall } from '@/lib/usePwaInstall';
import { ToolbarButton } from './ToolbarButton';
import { ViewSettingsForm } from './ViewSettingsForm';

const VIEW_MENU_WIDTH = 240;

export function ViewMenu() {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 48, left: 16 });
  const buttonRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { canInstall, install } = usePwaInstall();

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setCoords({
        top: rect.bottom + 6,
        left: clampPopoverLeft(rect.right - VIEW_MENU_WIDTH, VIEW_MENU_WIDTH, window.innerWidth),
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
          left: clampPopoverLeft(rect.right - VIEW_MENU_WIDTH, VIEW_MENU_WIDTH, window.innerWidth),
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
            style={{
              top: coords.top,
              left: coords.left,
              maxHeight: `calc(100dvh - ${coords.top}px - 8px)`,
            }}
            className="fixed z-50 w-60 bg-surface border border-border rounded shadow-xl p-3 flex flex-col gap-3 overflow-y-auto text-xs text-text select-none"
          >
            <ViewSettingsForm />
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
          </div>,
          document.body,
        )}
    </div>
  );
}
