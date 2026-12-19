import { describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from '@/lib/registerServiceWorker';

describe('registerServiceWorker', () => {
  it('does nothing and never throws outside production mode', () => {
    const onReady = vi.fn();
    expect(import.meta.env.PROD).toBe(false);
    expect(() => registerServiceWorker(onReady)).not.toThrow();
    expect(onReady).not.toHaveBeenCalled();
  });

  it('never throws when navigator is absent', () => {
    expect(typeof navigator === 'undefined' || !('serviceWorker' in navigator)).toBe(true);
    expect(() => registerServiceWorker()).not.toThrow();
  });
});
