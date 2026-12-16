import { describe, expect, it } from 'vitest';
import { hashString } from '@/engine/chips';

describe('hashString', () => {
  it('is deterministic and produces 14 lowercase hex characters', () => {
    const a = hashString('half-adder:v1');
    const b = hashString('half-adder:v1');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{14}$/);
    expect(hashString('')).toMatch(/^[0-9a-f]{14}$/);
  });

  it('produces different hashes for different inputs', () => {
    expect(hashString('abc')).not.toBe(hashString('abd'));
    expect(hashString('a')).not.toBe(hashString('aa'));
  });
});
