import { describe, expect, it } from 'vitest';
import { matchesQuery } from './useMediaQuery';

describe('matchesQuery', () => {
  it('returns false when window is undefined', () => {
    expect(matchesQuery('(min-width: 1280px)', undefined)).toBe(false);
  });

  it('returns false when window has no matchMedia', () => {
    expect(matchesQuery('(min-width: 1280px)', {})).toBe(false);
  });

  it('returns the matchMedia result when available', () => {
    expect(matchesQuery('(min-width: 1280px)', { matchMedia: () => ({ matches: true }) })).toBe(
      true,
    );
    expect(matchesQuery('(min-width: 1280px)', { matchMedia: () => ({ matches: false }) })).toBe(
      false,
    );
  });

  it('returns false if matchMedia throws', () => {
    expect(
      matchesQuery('(min-width: 1280px)', {
        matchMedia: () => {
          throw new Error('matchMedia unavailable');
        },
      }),
    ).toBe(false);
  });
});
