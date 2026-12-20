import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { clampPopoverLeft } from '@/lib/layout';
import { type FileMenuItemId, fileMenuItems } from './fileMenuItems';
import { ToolbarButton } from './ToolbarButton';

const FILE_MENU_WIDTH = 176;

export interface FileMenuProps {
  handlers: Record<FileMenuItemId, () => void>;
  disabledIds?: Partial<Record<FileMenuItemId, boolean>>;
  touchFriendly?: boolean;
}

export function FileMenu({ handlers, disabledIds, touchFriendly = false }: FileMenuProps) {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 48, left: 16 });
  const buttonRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const updatePosition = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setCoords({
        top: rect.bottom + 6,
        left: clampPopoverLeft(rect.left, FILE_MENU_WIDTH, window.innerWidth),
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
          left: clampPopoverLeft(rect.left, FILE_MENU_WIDTH, window.innerWidth),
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
        title="File actions"
        className={touchFriendly ? 'min-h-[40px] min-w-[44px] justify-center' : undefined}
      >
        File
      </ToolbarButton>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={popoverRef}
            role="menu"
            aria-label="File menu"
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
            className="fixed z-50 w-44 bg-surface border border-border rounded shadow-xl p-1 flex flex-col gap-0.5 overflow-y-auto text-xs text-text select-none"
          >
            {fileMenuItems.map((item) => {
              const isDisabled = disabledIds?.[item.id] === true;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="menuitem"
                  disabled={isDisabled}
                  title={item.title}
                  onClick={() => {
                    setOpen(false);
                    handlers[item.id]();
                  }}
                  className={`w-full text-left px-2.5 ${touchFriendly ? 'py-2.5 min-h-11' : 'py-1.5'} rounded text-xs font-medium text-text hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </div>
  );
}
