import { describe, expect, it } from 'vitest';
import { snapPosition } from './snapPosition';

describe('snapPosition', () => {
  it('snaps coordinates to 8, 16, and 32 pixel grids', () => {
    expect(snapPosition({ x: 5, y: 11 }, 8, true)).toEqual({ x: 8, y: 8 });
    expect(snapPosition({ x: 25, y: 39 }, 16, true)).toEqual({ x: 32, y: 32 });
    expect(snapPosition({ x: 47, y: 49 }, 32, true)).toEqual({ x: 32, y: 64 });
  });

  it('returns the original position unchanged when disabled', () => {
    expect(snapPosition({ x: 13.7, y: -5.2 }, 16, false)).toEqual({ x: 13.7, y: -5.2 });
  });

  it('snaps negative coordinates to the nearest multiple', () => {
    expect(snapPosition({ x: -9, y: -7 }, 16, true)).toEqual({ x: -16, y: 0 });
    expect(snapPosition({ x: -24, y: -25 }, 16, true)).toEqual({ x: -16, y: -32 });
  });

  it('leaves already aligned positions unchanged', () => {
    expect(snapPosition({ x: 64, y: -32 }, 16, true)).toEqual({ x: 64, y: -32 });
    expect(snapPosition({ x: 0, y: 0 }, 8, true)).toEqual({ x: 0, y: 0 });
  });
});
