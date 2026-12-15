import { describe, expect, it } from 'vitest';
import { waveformPath, waveformWidth } from './waveformPath';

describe('waveformPath', () => {
  it('returns empty string for empty input', () => {
    expect(waveformPath([], 10, 20, 4)).toBe('');
  });

  it('produces starting point and single H segment without V for [1, 1, 1]', () => {
    const path = waveformPath([1, 1, 1], 10, 20, 4);
    expect(path).toBe('M 0 4 H 30');
    expect(path).not.toContain('V');
  });

  it('produces one V transition at x=10 for [0, 1]', () => {
    const path = waveformPath([0, 1], 10, 20, 4);
    expect(path).toBe('M 0 16 H 10 V 4 H 20');
  });

  it('merges consecutive equal samples into a single H segment in [1, 0, 0, 1]', () => {
    const path = waveformPath([1, 0, 0, 1], 10, 20, 4);
    expect(path).toBe('M 0 4 H 10 V 16 H 30 V 4 H 40');
  });

  it('formats numbers with at most 2 decimals and no trailing .00', () => {
    // stepWidth 10.5, height 21, padding 4.25
    const path = waveformPath([1, 0], 10.5, 21, 4.25);
    expect(path).toBe('M 0 4.25 H 10.5 V 16.75 H 21');
    expect(path).not.toContain('.00');
  });

  it('computes correct waveformWidth', () => {
    expect(waveformWidth(5, 24)).toBe(120);
    expect(waveformWidth(0, 24)).toBe(0);
  });
});
