import { describe, expect, it } from 'vitest';
import { genericLabelPadding } from './genericPadding';

describe('genericLabelPadding', () => {
  it('returns minimum padding 20 for empty label lists', () => {
    expect(genericLabelPadding([], [])).toEqual({ left: 20, right: 20 });
  });

  it('computes 26 for a 2-char label and 38 for a 4-char label', () => {
    expect(genericLabelPadding(['D0'], ['Q0'])).toEqual({ left: 26, right: 26 });
    expect(genericLabelPadding(['LOAD'], ['A>B'])).toEqual({ left: 38, right: 32 });
    expect(genericLabelPadding(['DOWN'], ['OUT1'])).toEqual({ left: 38, right: 38 });
  });

  it('clamps very long labels at 44 independently per side', () => {
    expect(genericLabelPadding(['VERY_LONG_PIN'], [])).toEqual({ left: 44, right: 20 });
    expect(genericLabelPadding(['A'], ['CarryOutPinLong'])).toEqual({ left: 20, right: 44 });
  });
});
