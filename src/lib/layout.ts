export const PHONE_LAYOUT_QUERY = '(max-width: 767px), (pointer: coarse) and (max-width: 1000px)';

export type PhoneDrawer = 'palette' | 'inspector' | 'run' | 'data' | 'more';

export function nextDrawer(
  current: PhoneDrawer | null,
  requested: PhoneDrawer,
): PhoneDrawer | null {
  return current === requested ? null : requested;
}

export function isDesktopSiteOnPhone(env: {
  innerWidth: number;
  screenWidth: number;
  coarse: boolean;
}): boolean {
  return env.coarse && env.innerWidth >= 900 && env.screenWidth <= 600;
}

export function clampPopoverLeft(
  desiredLeft: number,
  popoverWidth: number,
  viewportWidth: number,
  margin = 8,
): number {
  const maxLeft = Math.max(margin, viewportWidth - popoverWidth - margin);
  return Math.min(Math.max(desiredLeft, margin), maxLeft);
}
