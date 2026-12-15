import { describe, expect, it } from 'vitest';
import type { KeyLike } from './shortcutMatch';
import { matchUndoShortcut } from './undoShortcutMatch';

describe('undoShortcutMatch', () => {
  const baseEvent = (overrides: Partial<KeyLike> = {}): KeyLike => ({
    key: 'z',
    code: 'KeyZ',
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    shiftKey: false,
    ...overrides,
  });

  it('matches Ctrl+Z and Meta+Z as undo', () => {
    expect(matchUndoShortcut(baseEvent({ ctrlKey: true, key: 'z', code: 'KeyZ' }))).toBe('undo');
    expect(matchUndoShortcut(baseEvent({ metaKey: true, key: 'z', code: 'KeyZ' }))).toBe('undo');
  });

  it('matches Ctrl+Shift+Z, Meta+Shift+Z, and Ctrl+Y as redo', () => {
    expect(
      matchUndoShortcut(baseEvent({ ctrlKey: true, shiftKey: true, key: 'Z', code: 'KeyZ' })),
    ).toBe('redo');
    expect(
      matchUndoShortcut(baseEvent({ metaKey: true, shiftKey: true, key: 'Z', code: 'KeyZ' })),
    ).toBe('redo');
    expect(matchUndoShortcut(baseEvent({ ctrlKey: true, key: 'y', code: 'KeyY' }))).toBe('redo');
  });

  it('returns null for plain z, Ctrl+Alt+Z, and Ctrl+C', () => {
    expect(matchUndoShortcut(baseEvent({ key: 'z', code: 'KeyZ' }))).toBeNull();
    expect(
      matchUndoShortcut(baseEvent({ ctrlKey: true, altKey: true, key: 'z', code: 'KeyZ' })),
    ).toBeNull();
    expect(matchUndoShortcut(baseEvent({ ctrlKey: true, key: 'c', code: 'KeyC' }))).toBeNull();
  });

  it('matches by code alone and uppercase key when Caps Lock is on', () => {
    expect(matchUndoShortcut(baseEvent({ ctrlKey: true, key: 'я', code: 'KeyZ' }))).toBe('undo');
    expect(matchUndoShortcut(baseEvent({ ctrlKey: true, key: 'н', code: 'KeyY' }))).toBe('redo');
    expect(matchUndoShortcut(baseEvent({ ctrlKey: true, key: 'Z', code: '' }))).toBe('undo');
  });
});
