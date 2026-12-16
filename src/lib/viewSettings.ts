export type WireStyle = 'step' | 'curve' | 'straight';
export type GridSize = 8 | 16 | 32;

export interface ViewSettings {
  snapEnabled: boolean;
  gridSize: GridSize;
  showGrid: boolean;
  wireStyle: WireStyle;
  minimapOpen: boolean;
}

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  snapEnabled: true,
  gridSize: 16,
  showGrid: true,
  wireStyle: 'step',
  minimapOpen: false,
};

export const VIEW_SETTINGS_KEY = 'logicsim:view:v1';

export function isValidGridSize(value: unknown): value is GridSize {
  return value === 8 || value === 16 || value === 32;
}

export function isValidWireStyle(value: unknown): value is WireStyle {
  return value === 'step' || value === 'curve' || value === 'straight';
}

export function normalizeViewSettings(raw: unknown): ViewSettings {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ...DEFAULT_VIEW_SETTINGS };
  }

  const obj = raw as Record<string, unknown>;

  return {
    snapEnabled:
      typeof obj.snapEnabled === 'boolean' ? obj.snapEnabled : DEFAULT_VIEW_SETTINGS.snapEnabled,
    gridSize: isValidGridSize(obj.gridSize) ? obj.gridSize : DEFAULT_VIEW_SETTINGS.gridSize,
    showGrid: typeof obj.showGrid === 'boolean' ? obj.showGrid : DEFAULT_VIEW_SETTINGS.showGrid,
    wireStyle: isValidWireStyle(obj.wireStyle) ? obj.wireStyle : DEFAULT_VIEW_SETTINGS.wireStyle,
    minimapOpen:
      typeof obj.minimapOpen === 'boolean' ? obj.minimapOpen : DEFAULT_VIEW_SETTINGS.minimapOpen,
  };
}

export function parseViewSettings(text: string | null): ViewSettings {
  if (text === null) {
    return { ...DEFAULT_VIEW_SETTINGS };
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return normalizeViewSettings(parsed);
  } catch {
    return { ...DEFAULT_VIEW_SETTINGS };
  }
}

export function serializeViewSettings(settings: ViewSettings): string {
  return JSON.stringify({ version: 1, ...settings });
}
