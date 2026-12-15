import { useEffect } from 'react';
import { useHistoryStore } from '@/store/historyStore';
import { isEditableTarget } from './shortcutMatch';
import { matchUndoShortcut } from './undoShortcutMatch';

/**
 * Registers global undo/redo keyboard shortcuts (Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z, Ctrl/Cmd+Y)
 * while preserving native undo/redo inside editable text fields.
 */
export function useUndoShortcuts() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;

      if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) {
        return;
      }

      const action = matchUndoShortcut(event);
      if (action === 'undo') {
        event.preventDefault();
        useHistoryStore.getState().undo();
      } else if (action === 'redo') {
        event.preventDefault();
        useHistoryStore.getState().redo();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
