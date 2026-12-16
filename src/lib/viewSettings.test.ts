import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VIEW_SETTINGS,
  normalizeViewSettings,
  parseViewSettings,
  serializeViewSettings,
} from './viewSettings';

describe('viewSettings', () => {
  it('defines expected defaults', () => {
    expect(DEFAULT_VIEW_SETTINGS).toEqual({
      snapEnabled: true,
      gridSize: 16,
      showGrid: true,
      wireStyle: 'step',
      minimapOpen: false,
    });
  });

  it('normalizeViewSettings keeps valid values and replaces invalid fields with defaults', () => {
    expect(
      normalizeViewSettings({
        snapEnabled: false,
        gridSize: 32,
        showGrid: false,
        wireStyle: 'curve',
        minimapOpen: true,
      }),
    ).toEqual({
      snapEnabled: false,
      gridSize: 32,
      showGrid: false,
      wireStyle: 'curve',
      minimapOpen: true,
    });

    expect(
      normalizeViewSettings({
        snapEnabled: 'yes',
        gridSize: 20,
        showGrid: 1,
        wireStyle: 'zigzag',
        minimapOpen: null,
      }),
    ).toEqual(DEFAULT_VIEW_SETTINGS);

    expect(
      normalizeViewSettings({
        snapEnabled: false,
        gridSize: '16',
        showGrid: true,
        wireStyle: 'straight',
        minimapOpen: true,
      }),
    ).toEqual({
      snapEnabled: false,
      gridSize: 16,
      showGrid: true,
      wireStyle: 'straight',
      minimapOpen: true,
    });
  });

  it('normalizeViewSettings returns defaults for non-object inputs', () => {
    expect(normalizeViewSettings(null)).toEqual(DEFAULT_VIEW_SETTINGS);
    expect(normalizeViewSettings('x')).toEqual(DEFAULT_VIEW_SETTINGS);
    expect(normalizeViewSettings([])).toEqual(DEFAULT_VIEW_SETTINGS);
    expect(normalizeViewSettings(5)).toEqual(DEFAULT_VIEW_SETTINGS);
  });

  it('parseViewSettings handles null, invalid JSON, arrays, and serialized round trips', () => {
    expect(parseViewSettings(null)).toEqual(DEFAULT_VIEW_SETTINGS);
    expect(parseViewSettings('{not json')).toEqual(DEFAULT_VIEW_SETTINGS);
    expect(parseViewSettings('[]')).toEqual(DEFAULT_VIEW_SETTINGS);

    const custom = {
      snapEnabled: false,
      gridSize: 8 as const,
      showGrid: false,
      wireStyle: 'straight' as const,
      minimapOpen: true,
    };
    const serialized = serializeViewSettings(custom);
    expect(JSON.parse(serialized)).toEqual({ version: 1, ...custom });
    expect(parseViewSettings(serialized)).toEqual(custom);
  });
});
