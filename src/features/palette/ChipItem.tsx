import { chipTypeOf } from '@/engine';
import { type ChipSummary, getBrowserStorage, useChipStore } from '@/store';

interface ChipItemProps {
  chip: ChipSummary;
  isPhone?: boolean;
  armed?: boolean;
  onTap?: (partId: string) => void;
}

export function ChipItem({ chip, isPhone = false, armed = false, onTap }: ChipItemProps) {
  const partId = chipTypeOf(chip.id);

  const onDragStart = (event: React.DragEvent) => {
    event.dataTransfer.setData('application/x-logic-component', partId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDelete = (event: React.MouseEvent) => {
    event.stopPropagation();
    const confirmed = window.confirm(
      `Delete chip "${chip.name}" from your library? Circuits that already use it keep working.`,
    );
    if (!confirmed) return;

    const storage = getBrowserStorage();
    if (storage) {
      useChipStore.getState().removeChip(storage, chip.id);
    } else {
      useChipStore.setState((state) => ({
        chips: state.chips.filter((c) => c.id !== chip.id),
        version: state.version + 1,
      }));
    }
  };

  const phoneProps = isPhone
    ? {
        role: 'button' as const,
        tabIndex: 0,
        'aria-pressed': armed,
        onClick: () => onTap?.(partId),
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onTap?.(partId);
          }
        },
      }
    : {};

  return (
    <div
      draggable
      onDragStart={onDragStart}
      title={`${chip.inputs} in, ${chip.outputs} out`}
      className={`flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border text-text hover:bg-surface-2 hover:border-border cursor-grab active:cursor-grabbing select-none transition-colors ${
        isPhone ? 'min-h-11 ' : ''
      }${armed ? 'bg-accent/15 ring-1 ring-accent border-accent' : 'border-border bg-surface'}`}
      {...phoneProps}
    >
      <span className="truncate min-w-0">{chip.name}</span>
      <button
        type="button"
        draggable={false}
        aria-label={`Delete chip ${chip.name}`}
        title={`Delete chip ${chip.name}`}
        onMouseDown={(e) => e.stopPropagation()}
        onClick={handleDelete}
        className={`flex-none ${isPhone ? 'w-8 h-8' : 'w-5 h-5'} flex items-center justify-center rounded text-text-muted hover:text-danger hover:bg-surface cursor-pointer transition-colors leading-none`}
      >
        ×
      </button>
    </div>
  );
}
