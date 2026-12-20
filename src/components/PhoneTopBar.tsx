import { useMemo, useRef } from 'react';
import { serializeCircuit } from '@/model';
import { useCircuitStore } from '@/store/circuitStore';
import { selectCanRedo, selectCanUndo, useHistoryStore } from '@/store/historyStore';
import { usePersistenceStore } from '@/store/persistenceStore';
import { useUiStore } from '@/store/uiStore';
import { usePersistenceActions } from '@/features/library';
import { BrandLogo } from './BrandLogo';
import { CircuitNameField } from './CircuitNameField';
import { FileMenu } from './FileMenu';
import type { FileMenuItemId } from './fileMenuItems';

export function PhoneTopBar() {
  const openExamples = useUiStore((state) => state.openExamples);
  const openChipDialog = useUiStore((state) => state.openChipDialog);

  const circuit = useCircuitStore((state) => state.circuit);
  const savedSnapshot = usePersistenceStore((state) => state.savedSnapshot);
  const currentLibraryId = usePersistenceStore((state) => state.currentLibraryId);
  const canUndo = useHistoryStore(selectCanUndo);
  const canRedo = useHistoryStore(selectCanRedo);
  const undo = useHistoryStore((state) => state.undo);
  const redo = useHistoryStore((state) => state.redo);

  const { newCircuit, save, openLibrary, importFile, exportCircuit } = usePersistenceActions();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isDirty = useMemo(() => {
    return savedSnapshot === null
      ? circuit.components.length > 0
      : serializeCircuit(circuit) !== savedSnapshot;
  }, [circuit, savedSnapshot]);

  const fileHandlers: Record<FileMenuItemId, () => void> = {
    new: newCircuit,
    save,
    load: openLibrary,
    import: () => fileInputRef.current?.click(),
    export: exportCircuit,
    examples: openExamples,
    chip: openChipDialog,
  };

  const disabledFileIds: Partial<Record<FileMenuItemId, boolean>> = {
    chip: circuit.components.length === 0,
  };

  return (
    <header className="w-full bg-surface border-b border-border flex-none select-none pt-[env(safe-area-inset-top)]">
      <div className="h-12 w-full flex items-center gap-1.5 px-2 min-w-0">
        <BrandLogo size={24} className="shrink-0" />

        <CircuitNameField className="bg-surface-2 border border-border focus:border-accent rounded px-2 py-1 text-xs text-text focus:outline-none min-w-0 flex-1 truncate" />

        {isDirty ? (
          <span
            role="status"
            aria-label="Unsaved changes"
            title="You have changes that are not saved. Press Ctrl+S to save."
            className="w-2.5 h-2.5 rounded-full bg-warning shrink-0"
          />
        ) : currentLibraryId !== null ? (
          <span
            role="status"
            aria-label="Saved"
            title="Saved"
            className="w-2.5 h-2.5 rounded-full bg-signal-high shrink-0"
          />
        ) : null}

        <button
          type="button"
          disabled={!canUndo}
          onClick={undo}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded border border-transparent text-text-muted hover:text-text hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0 transition-colors"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 7v6h6" />
            <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
          </svg>
        </button>

        <button
          type="button"
          disabled={!canRedo}
          onClick={redo}
          aria-label="Redo"
          title="Redo (Ctrl+Shift+Z)"
          className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded border border-transparent text-text-muted hover:text-text hover:bg-surface-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0 transition-colors"
        >
          <svg
            className="w-4 h-4"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M21 7v6h-6" />
            <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
          </svg>
        </button>

        <div className="shrink-0">
          <FileMenu handlers={fileHandlers} disabledIds={disabledFileIds} touchFriendly />
        </div>

        <input
          ref={fileInputRef}
          id="import-circuit-file"
          name="importCircuitFile"
          aria-label="Import circuit JSON file"
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void importFile(file);
            }
            e.target.value = '';
          }}
        />
      </div>
    </header>
  );
}
