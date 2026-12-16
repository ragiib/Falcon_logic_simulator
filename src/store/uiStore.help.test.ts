import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from './uiStore';

describe('uiStore help modal', () => {
  beforeEach(() => {
    useUiStore.setState({ helpOpen: false });
  });

  it('toggles helpOpen via openHelp and closeHelp', () => {
    expect(useUiStore.getState().helpOpen).toBe(false);

    useUiStore.getState().openHelp();
    expect(useUiStore.getState().helpOpen).toBe(true);

    useUiStore.getState().closeHelp();
    expect(useUiStore.getState().helpOpen).toBe(false);
  });
});
