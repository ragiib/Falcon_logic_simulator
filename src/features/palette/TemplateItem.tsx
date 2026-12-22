import { formatTemplatePart } from '@/lib/touchEdit';
import type { TemplateDefinition } from '@/model';

interface TemplateItemProps {
  template: TemplateDefinition;
  isPhone?: boolean;
  armed?: boolean;
  onTap?: (partId: string) => void;
}

export function TemplateItem({
  template,
  isPhone = false,
  armed = false,
  onTap,
}: TemplateItemProps) {
  const partId = formatTemplatePart(template.id);

  const onDragStart = (event: React.DragEvent) => {
    event.dataTransfer.setData('application/x-logic-template', template.id);
    event.dataTransfer.effectAllowed = 'move';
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
      title={template.description}
      className={`px-2.5 py-1.5 text-xs font-medium rounded border text-text hover:bg-surface-2 hover:border-border cursor-grab active:cursor-grabbing select-none transition-colors ${
        isPhone ? 'min-h-11 flex items-center ' : ''
      }${armed ? 'bg-accent/15 ring-1 ring-accent border-accent' : 'border-border bg-surface'}`}
      {...phoneProps}
    >
      <span>{template.name}</span>
    </div>
  );
}
