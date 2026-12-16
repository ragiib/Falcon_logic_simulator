import { Modal } from '@/components/Modal';
import { useUiStore } from '@/store';
import { shortcutGroups } from './shortcutList';

export function ShortcutsDialog() {
  const closeHelp = useUiStore((state) => state.closeHelp);

  return (
    <Modal title="Keyboard shortcuts" onClose={closeHelp}>
      <div className="flex flex-col gap-4 text-xs">
        {shortcutGroups.map((group) => (
          <section key={group.title} className="flex flex-col gap-2">
            <h3 className="text-[10px] font-semibold uppercase tracking-wider text-text-muted border-b border-border pb-1">
              {group.title}
            </h3>
            <div className="flex flex-col gap-1.5">
              {group.items.map((item) => (
                <div key={item.keys} className="flex items-center justify-between gap-3 py-0.5">
                  <span className="text-text">{item.action}</span>
                  <kbd className="bg-surface-2 border border-border rounded px-1.5 py-0.5 text-xs font-mono text-text shrink-0">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </Modal>
  );
}
