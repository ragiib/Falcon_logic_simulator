import { useMemo, useState } from 'react';
import { MAX_CHIP_NAME_LENGTH, createChipDefinition, getChipDefinition } from '@/engine';
import { Modal } from '@/components/Modal';
import {
  getBrowserStorage,
  useChipStore,
  useCircuitStore,
  useToastStore,
  useUiStore,
} from '@/store';
import { buildChipSource, previewChip } from './chipDraft';

export function SaveChipDialog() {
  const closeChipDialog = useUiStore((state) => state.closeChipDialog);
  const [circuit] = useState(() => useCircuitStore.getState().circuit);
  const [name, setName] = useState(() =>
    circuit.name === 'Untitled circuit' ? '' : circuit.name.slice(0, MAX_CHIP_NAME_LENGTH),
  );
  const [saveError, setSaveError] = useState<string | null>(null);

  const preview = useMemo(() => previewChip(circuit, name), [circuit, name]);
  const alreadyExists = preview.chipId !== null && getChipDefinition(preview.chipId) !== undefined;

  const handleSave = () => {
    const res = createChipDefinition(buildChipSource(circuit), name);
    if (!res.ok) {
      setSaveError(res.error);
      useToastStore.getState().pushToast('error', res.error);
      return;
    }

    const storage = getBrowserStorage();
    const addRes = useChipStore.getState().addChip(storage, res.chip);
    if (!addRes.ok) {
      setSaveError(addRes.error);
      useToastStore.getState().pushToast('error', addRes.error);
      return;
    }

    closeChipDialog();
    useToastStore
      .getState()
      .pushToast('success', `Saved chip "${res.chip.name}". Find it under My chips.`);

    if (storage === null) {
      useToastStore
        .getState()
        .pushToast(
          'info',
          'Browser storage is unavailable: the chip is available only until you reload.',
        );
    }
  };

  const displayedError = saveError ?? preview.error;

  return (
    <Modal title="Save as chip" onClose={closeChipDialog}>
      <div className="flex flex-col gap-4 text-xs">
        <p className="text-text-muted leading-snug">
          Packages the current circuit as a reusable chip. Labeled Input Switches become input pins
          and labeled Output LEDs become output pins.
        </p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="chip-name" className="text-text font-medium">
            Chip name
          </label>
          <input
            id="chip-name"
            name="chipName"
            type="text"
            maxLength={MAX_CHIP_NAME_LENGTH}
            autoFocus
            value={name}
            placeholder="e.g. Half Adder"
            onChange={(e) => {
              setName(e.target.value);
              if (saveError !== null) {
                setSaveError(null);
              }
            }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === 'Enter' && preview.error === null) {
                e.preventDefault();
                handleSave();
              }
            }}
            className="px-2.5 py-1.5 rounded border border-border bg-surface-2 text-text text-xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-accent"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 rounded border border-border bg-surface-2/60 p-3">
          <div className="flex flex-col gap-1.5 min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Inputs ({preview.inputs.length})
            </span>
            {preview.inputs.length === 0 ? (
              <span className="text-text-muted italic">None</span>
            ) : (
              <ul className="flex flex-col gap-1">
                {preview.inputs.map((port, idx) => (
                  <li key={`${port.label}-${idx}`} className="font-mono text-text truncate">
                    {port.label}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex flex-col gap-1.5 min-w-0">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted">
              Outputs ({preview.outputs.length})
            </span>
            {preview.outputs.length === 0 ? (
              <span className="text-text-muted italic">None</span>
            ) : (
              <ul className="flex flex-col gap-1">
                {preview.outputs.map((port, idx) => (
                  <li key={`${port.label}-${idx}`} className="font-mono text-text truncate">
                    {port.label}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {displayedError !== null && (
          <p role="alert" className="text-warning leading-snug">
            {displayedError}
          </p>
        )}

        {alreadyExists && (
          <p className="text-text-muted leading-snug">This exact chip already exists.</p>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={closeChipDialog}
            className="px-3 py-1.5 rounded border border-border bg-surface text-text hover:bg-surface-2 text-xs font-medium cursor-pointer transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={preview.error !== null}
            onClick={handleSave}
            className="px-3 py-1.5 rounded border border-accent bg-accent text-bg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-medium cursor-pointer transition-opacity"
          >
            Save chip
          </button>
        </div>
      </div>
    </Modal>
  );
}
