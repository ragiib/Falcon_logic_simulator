import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_VIEW_SETTINGS,
  VIEW_SETTINGS_KEY,
  parseViewSettings,
  serializeViewSettings,
} from '@/lib/viewSettings';
import type { StorageLike } from './circuitLibrary';

class MockStorage implements StorageLike {
  private map = new Map<string, string>();
  getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
  removeItem(key: string): void {
    this.map.delete(key);
  }
}

let activeStorage: StorageLike | null = new MockStorage();

vi.mock('@/store/circuitLibrary', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./circuitLibrary')>();
  return {
    ...actual,
    getBrowserStorage: () => activeStorage,
  };
});

import { persistViewSettings, useViewStore } from './viewStore';

describe('useViewStore', () => {
  beforeEach(() => {
    activeStorage = new MockStorage();
    useViewStore.setState({ ...DEFAULT_VIEW_SETTINGS });
  });

  it('updates each setting, persists serialized value, and ignores invalid inputs', () => {
    useViewStore.getState().setSnapEnabled(false);
    useViewStore.getState().setGridSize(32);
    useViewStore.getState().setShowGrid(false);
    useViewStore.getState().setWireStyle('curve');
    useViewStore.getState().toggleMinimap();

    expect(useViewStore.getState()).toMatchObject({
      snapEnabled: false,
      gridSize: 32,
      showGrid: false,
      wireStyle: 'curve',
      minimapOpen: true,
    });

    const persisted = activeStorage?.getItem(VIEW_SETTINGS_KEY) ?? null;
    expect(parseViewSettings(persisted)).toEqual({
      snapEnabled: false,
      gridSize: 32,
      showGrid: false,
      wireStyle: 'curve',
      minimapOpen: true,
    });

    // Invalid inputs ignored
    useViewStore.getState().setGridSize(20 as never);
    useViewStore.getState().setWireStyle('zigzag' as never);
    useViewStore.getState().setSnapEnabled('yes' as never);
    expect(useViewStore.getState().gridSize).toBe(32);
    expect(useViewStore.getState().wireStyle).toBe('curve');
    expect(useViewStore.getState().snapEnabled).toBe(false);
  });

  it('resetViewSettings restores defaults and persists them', () => {
    useViewStore.getState().setGridSize(8);
    useViewStore.getState().toggleMinimap();
    useViewStore.getState().resetViewSettings();

    expect(useViewStore.getState()).toMatchObject(DEFAULT_VIEW_SETTINGS);
    expect(parseViewSettings(activeStorage?.getItem(VIEW_SETTINGS_KEY) ?? null)).toEqual(
      DEFAULT_VIEW_SETTINGS,
    );
  });

  it('hydrate loads saved settings and falls back to defaults on corrupt text or null', () => {
    const savedStorage = new MockStorage();
    savedStorage.setItem(
      VIEW_SETTINGS_KEY,
      serializeViewSettings({
        snapEnabled: false,
        gridSize: 8,
        showGrid: true,
        wireStyle: 'straight',
        minimapOpen: true,
      }),
    );

    useViewStore.getState().hydrate(savedStorage);
    expect(useViewStore.getState()).toMatchObject({
      snapEnabled: false,
      gridSize: 8,
      showGrid: true,
      wireStyle: 'straight',
      minimapOpen: true,
    });

    savedStorage.setItem(VIEW_SETTINGS_KEY, '{corrupt');
    useViewStore.getState().hydrate(savedStorage);
    expect(useViewStore.getState()).toMatchObject(DEFAULT_VIEW_SETTINGS);

    useViewStore.getState().setGridSize(32);
    useViewStore.getState().hydrate(null);
    expect(useViewStore.getState()).toMatchObject(DEFAULT_VIEW_SETTINGS);
  });

  it('does not throw when storage setItem throws', () => {
    const throwingStorage: StorageLike = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
      removeItem: () => {},
    };

    activeStorage = throwingStorage;
    expect(() => useViewStore.getState().setGridSize(8)).not.toThrow();
    expect(useViewStore.getState().gridSize).toBe(8);
    expect(() => persistViewSettings(throwingStorage, DEFAULT_VIEW_SETTINGS)).not.toThrow();
  });
});
