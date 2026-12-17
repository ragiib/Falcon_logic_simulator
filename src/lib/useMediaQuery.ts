import { useSyncExternalStore } from 'react';

export interface MediaQueryWindowLike {
  matchMedia?: (query: string) => { matches: boolean };
}

export function matchesQuery(query: string, win: MediaQueryWindowLike | undefined): boolean {
  if (!win || typeof win.matchMedia !== 'function') {
    return false;
  }
  try {
    return Boolean(win.matchMedia(query).matches);
  } catch {
    return false;
  }
}

export function useMediaQuery(query: string): boolean {
  const subscribe = (onStoreChange: () => void) => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => {};
    }
    let mql: MediaQueryList;
    try {
      mql = window.matchMedia(query);
    } catch {
      return () => {};
    }
    mql.addEventListener('change', onStoreChange);
    return () => {
      mql.removeEventListener('change', onStoreChange);
    };
  };

  const getSnapshot = () => matchesQuery(query, typeof window === 'undefined' ? undefined : window);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
