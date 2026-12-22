import type { ComponentDefinition } from '@/engine';
import { isGateType, GateSymbol } from '../canvas';

interface PaletteItemProps {
  definition: ComponentDefinition;
  isPhone?: boolean;
  armed?: boolean;
  onTap?: (partId: string) => void;
}

export function PaletteItem({
  definition,
  isPhone = false,
  armed = false,
  onTap,
}: PaletteItemProps) {
  const onDragStart = (event: React.DragEvent) => {
    event.dataTransfer.setData('application/x-logic-component', definition.type);
    event.dataTransfer.effectAllowed = 'move';
  };

  const phoneProps = isPhone
    ? {
        role: 'button' as const,
        tabIndex: 0,
        'aria-pressed': armed,
        onClick: () => onTap?.(definition.type),
        onKeyDown: (event: React.KeyboardEvent) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onTap?.(definition.type);
          }
        },
      }
    : {};

  return (
    <div
      draggable
      onDragStart={onDragStart}
      title={isPhone ? 'Tap to arm, then tap the canvas' : 'Drag onto the canvas'}
      className={`flex items-center gap-2 px-2.5 py-1.5 text-xs font-medium rounded border text-text hover:bg-surface-2 hover:border-border cursor-grab active:cursor-grabbing select-none transition-colors ${
        isPhone ? 'min-h-11 ' : ''
      }${armed ? 'bg-accent/15 ring-1 ring-accent border-accent' : 'border-border bg-surface'}`}
      {...phoneProps}
    >
      {isGateType(definition.type) && (
        <GateSymbol
          type={definition.type}
          width={44}
          height={26}
          inputCount={definition.type === 'not' ? 1 : 2}
          showLabel={false}
          strokeWidth={1.5}
        />
      )}
      <span>{definition.label}</span>
    </div>
  );
}
