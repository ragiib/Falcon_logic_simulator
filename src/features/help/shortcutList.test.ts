import { describe, expect, it } from 'vitest';
import { shortcutGroups } from './shortcutList';

describe('shortcutList', () => {
  it('has the expected groups and item counts', () => {
    expect(shortcutGroups.map((g) => g.title)).toEqual(['Editing', 'File', 'Canvas', 'Help']);
    expect(shortcutGroups.map((g) => g.items.length)).toEqual([7, 1, 5, 1]);
  });

  it('has unique keys and non-empty keys/actions on every item', () => {
    const seenKeys = new Set<string>();
    for (const group of shortcutGroups) {
      for (const item of group.items) {
        expect(item.keys.trim().length).toBeGreaterThan(0);
        expect(item.action.trim().length).toBeGreaterThan(0);
        expect(seenKeys.has(item.keys)).toBe(false);
        seenKeys.add(item.keys);
      }
    }
  });
});
