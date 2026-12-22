import { Modal } from '@/components/Modal';
import { examples, type ExampleCategory, type ExampleDefinition } from '@/model';
import { usePersistenceStore, useToastStore, useUiStore } from '@/store';

const CATEGORY_ORDER: readonly ExampleCategory[] = [
  'Gates',
  'Combinational',
  'Sequential',
  'Counters',
];

function ExamplesDialogContent({ onClose }: { onClose: () => void }) {
  const handleOpenExample = (example: ExampleDefinition) => {
    if (usePersistenceStore.getState().isDirty()) {
      const confirmed = window.confirm('Discard unsaved changes and open this example?');
      if (!confirmed) return;
    }

    const res = usePersistenceStore.getState().loadExample(example.id);
    if (res.ok) {
      useUiStore.getState().clearTouchState();
      onClose();
      useToastStore.getState().pushToast('success', `Opened example "${example.name}"`);
    } else {
      useToastStore.getState().pushToast('error', res.error);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {CATEGORY_ORDER.map((category) => {
        const items = examples.filter((e) => e.category === category);
        if (items.length === 0) return null;

        return (
          <section
            key={category}
            aria-label={`${category} examples`}
            className="flex flex-col gap-2"
          >
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted">
              {category}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {items.map((example) => (
                <div
                  key={example.id}
                  className="p-3 rounded border border-border bg-surface-2/60 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex flex-col gap-1 min-w-0">
                    <div className="text-xs font-semibold text-text">{example.name}</div>
                    <p className="text-[11px] text-text-muted leading-snug">
                      {example.description}
                    </p>
                    <p className="text-[11px] italic text-text-muted leading-snug">
                      Try: {example.hint}
                    </p>
                  </div>
                  <div className="flex justify-end">
                    <button
                      id={`open-example-${example.id}`}
                      type="button"
                      aria-label={`Open example ${example.name}`}
                      onClick={() => handleOpenExample(example)}
                      className="px-2.5 py-1 rounded border border-border bg-surface text-text hover:bg-surface-2 hover:border-accent text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
                    >
                      Open
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function ExamplesDialog() {
  const examplesOpen = useUiStore((state) => state.examplesOpen);
  const closeExamples = useUiStore((state) => state.closeExamples);

  if (!examplesOpen) {
    return null;
  }

  return (
    <Modal title="Examples" wide onClose={closeExamples}>
      <ExamplesDialogContent onClose={closeExamples} />
    </Modal>
  );
}
