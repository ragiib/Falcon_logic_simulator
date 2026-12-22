import { describe, expect, it } from 'vitest';
import {
  formatHandleKey,
  formatTemplatePart,
  isLongPress,
  nextArmed,
  parseArmedPart,
  parseHandleKey,
  toggleInSelection,
} from '@/lib/touchEdit';

describe('touchEdit helpers', () => {
  describe('nextArmed', () => {
    it('arms tapped item when nothing is armed', () => {
      expect(nextArmed(null, 'and')).toBe('and');
    });

    it('disarms when tapping the already armed item', () => {
      expect(nextArmed('and', 'and')).toBeNull();
    });

    it('switches to a different item when another is armed', () => {
      expect(nextArmed('and', 'or')).toBe('or');
    });
  });

  describe('toggleInSelection', () => {
    it('adds an id when absent without mutating input array', () => {
      const input = ['a', 'b'];
      const result = toggleInSelection(input, 'c');
      expect(result).toEqual(['a', 'b', 'c']);
      expect(input).toEqual(['a', 'b']);
    });

    it('removes an id when present while preserving order', () => {
      const input = ['a', 'b', 'c'];
      const result = toggleInSelection(input, 'b');
      expect(result).toEqual(['a', 'c']);
      expect(input).toEqual(['a', 'b', 'c']);
    });

    it('deduplicates existing entries and preserves first-seen order', () => {
      expect(toggleInSelection(['a', 'b', 'a', 'c'], 'd')).toEqual(['a', 'b', 'c', 'd']);
      expect(toggleInSelection(['a', 'b', 'a', 'c'], 'a')).toEqual(['b', 'c']);
    });
  });

  describe('isLongPress', () => {
    it('returns true at exactly 450 ms and 0 px movement', () => {
      expect(isLongPress(1000, 1450, 0)).toBe(true);
    });

    it('returns false at 449 ms', () => {
      expect(isLongPress(1000, 1449, 0)).toBe(false);
    });

    it('returns false when moved 11 px', () => {
      expect(isLongPress(1000, 1600, 11)).toBe(false);
    });

    it('returns true at exactly 10 px movement', () => {
      expect(isLongPress(1000, 1600, 10)).toBe(true);
    });

    it('supports custom duration and movement thresholds', () => {
      expect(isLongPress(0, 299, 5, 300, 15)).toBe(false);
      expect(isLongPress(0, 300, 15, 300, 15)).toBe(true);
      expect(isLongPress(0, 300, 16, 300, 15)).toBe(false);
    });
  });

  describe('handle and part keys', () => {
    it('round-trips handle keys including component ids with colons', () => {
      const key = formatHandleKey('c:1', 'in0');
      expect(parseHandleKey(key)).toEqual({ componentId: 'c:1', pinId: 'in0' });
      expect(parseHandleKey('invalid')).toBeNull();
    });

    it('round-trips template vs component armed part keys', () => {
      expect(parseArmedPart('and')).toEqual({ kind: 'component', type: 'and' });
      expect(parseArmedPart('chip:abc')).toEqual({ kind: 'component', type: 'chip:abc' });
      expect(parseArmedPart(formatTemplatePart('halfAdder'))).toEqual({
        kind: 'template',
        id: 'halfAdder',
      });
    });
  });
});
