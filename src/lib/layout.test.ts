import { describe, expect, it } from 'vitest';
import {
  PHONE_LAYOUT_QUERY,
  clampPopoverLeft,
  isDesktopSiteOnPhone,
  nextDrawer,
} from '@/lib/layout';

describe('layout helpers', () => {
  it('exports the exact phone layout media query', () => {
    expect(PHONE_LAYOUT_QUERY).toBe(
      '(max-width: 767px), (pointer: coarse) and (max-width: 1000px)',
    );
  });

  describe('nextDrawer', () => {
    it('opens the requested drawer when none is open', () => {
      expect(nextDrawer(null, 'palette')).toBe('palette');
    });

    it('closes the drawer when requesting the already open drawer', () => {
      expect(nextDrawer('palette', 'palette')).toBeNull();
    });

    it('switches to a different drawer when another is open', () => {
      expect(nextDrawer('palette', 'run')).toBe('run');
    });
  });

  describe('isDesktopSiteOnPhone', () => {
    it('returns true for coarse pointer with wide viewport on a small screen', () => {
      expect(isDesktopSiteOnPhone({ innerWidth: 980, screenWidth: 412, coarse: true })).toBe(true);
    });

    it('returns false for non-coarse pointer devices', () => {
      expect(isDesktopSiteOnPhone({ innerWidth: 980, screenWidth: 412, coarse: false })).toBe(
        false,
      );
    });

    it('returns false when viewport width is narrow', () => {
      expect(isDesktopSiteOnPhone({ innerWidth: 412, screenWidth: 412, coarse: true })).toBe(false);
    });

    it('returns false on large coarse-pointer screens (tablets)', () => {
      expect(isDesktopSiteOnPhone({ innerWidth: 1024, screenWidth: 1024, coarse: true })).toBe(
        false,
      );
    });
  });

  describe('clampPopoverLeft', () => {
    it('returns desired left unchanged when within bounds', () => {
      expect(clampPopoverLeft(100, 200, 800)).toBe(100);
    });

    it('clamps negative left to margin', () => {
      expect(clampPopoverLeft(-20, 200, 800)).toBe(8);
    });

    it('clamps left overflowing the right edge to viewport - width - margin', () => {
      expect(clampPopoverLeft(700, 200, 800)).toBe(592);
    });

    it('clamps to margin when popover is wider than viewport', () => {
      expect(clampPopoverLeft(50, 400, 320)).toBe(8);
    });
  });
});
