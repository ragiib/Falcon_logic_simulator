import { describe, expect, it } from 'vitest';
import { fileMenuItems } from './fileMenuItems';

describe('fileMenuItems', () => {
  it('contains the 7 file menu items in exact order with unique ids and non-empty fields', () => {
    expect(fileMenuItems).toHaveLength(7);
    expect(fileMenuItems.map((item) => item.id)).toEqual([
      'new',
      'save',
      'load',
      'import',
      'export',
      'examples',
      'chip',
    ]);
    expect(fileMenuItems.map((item) => item.label)).toEqual([
      'New',
      'Save',
      'Load',
      'Import',
      'Export',
      'Examples',
      'Save as chip',
    ]);

    const seen = new Set<string>();
    for (const item of fileMenuItems) {
      expect(seen.has(item.id)).toBe(false);
      seen.add(item.id);
      expect(item.label.trim().length).toBeGreaterThan(0);
      expect(item.title.trim().length).toBeGreaterThan(0);
    }
  });
});
