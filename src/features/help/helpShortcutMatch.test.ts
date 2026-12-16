import { describe, expect, it } from 'vitest';
import { matchHelpShortcut } from './helpShortcutMatch';

describe('matchHelpShortcut', () => {
  it('matches plain ? without modifiers', () => {
    expect(matchHelpShortcut({ key: '?', ctrlKey: false, metaKey: false, altKey: false })).toBe(
      true,
    );
  });

  it('rejects ? when ctrl, meta, or alt is pressed', () => {
    expect(matchHelpShortcut({ key: '?', ctrlKey: true, metaKey: false, altKey: false })).toBe(
      false,
    );
    expect(matchHelpShortcut({ key: '?', ctrlKey: false, metaKey: true, altKey: false })).toBe(
      false,
    );
    expect(matchHelpShortcut({ key: '?', ctrlKey: false, metaKey: false, altKey: true })).toBe(
      false,
    );
  });

  it('rejects other keys', () => {
    expect(matchHelpShortcut({ key: '/', ctrlKey: false, metaKey: false, altKey: false })).toBe(
      false,
    );
    expect(matchHelpShortcut({ key: 'h', ctrlKey: false, metaKey: false, altKey: false })).toBe(
      false,
    );
  });
});
