import { useEffect } from 'react';
import { isEditableTarget } from '@/features/canvas/shortcutMatch';
import { useUiStore } from '@/store';
import { matchHelpShortcut } from './helpShortcutMatch';

export function useHelpShortcut() {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (!matchHelpShortcut(event)) return;
      if (isEditableTarget(event.target) || isEditableTarget(document.activeElement)) {
        return;
      }

      event.preventDefault();
      const ui = useUiStore.getState();
      if (ui.helpOpen) {
        ui.closeHelp();
      } else {
        ui.openHelp();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);
}
