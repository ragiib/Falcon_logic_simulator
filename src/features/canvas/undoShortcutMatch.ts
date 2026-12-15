import type { KeyLike } from './shortcutMatch';

export type UndoShortcutAction = 'undo' | 'redo' | null;

export function matchUndoShortcut(e: KeyLike): UndoShortcutAction {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) {
    return null;
  }

  const code = e.code;
  const keyLower = e.key.toLowerCase();

  if (code === 'KeyZ' || keyLower === 'z') {
    return e.shiftKey ? 'redo' : 'undo';
  }
  if ((code === 'KeyY' || keyLower === 'y') && !e.shiftKey) {
    return 'redo';
  }

  return null;
}
