export interface TouchPillProps {
  label: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function TouchPill({ label, actionLabel, onAction }: TouchPillProps) {
  return (
    <div
      aria-live="polite"
      className="absolute top-2 left-2 right-2 z-20 flex justify-center pointer-events-none select-none"
    >
      <div className="pointer-events-auto max-w-full flex items-center gap-2 pl-3 pr-1 py-0.5 rounded-full bg-surface border border-accent shadow-lg text-xs text-text">
        <span className="truncate font-medium">{label}</span>
        {actionLabel && onAction && (
          <button
            type="button"
            onClick={onAction}
            className="min-w-[40px] min-h-[40px] px-2.5 flex items-center justify-center rounded-full text-xs font-semibold text-accent hover:bg-surface-2 cursor-pointer shrink-0 transition-colors"
          >
            {actionLabel}
          </button>
        )}
      </div>
    </div>
  );
}
