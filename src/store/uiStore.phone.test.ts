import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store/uiStore';

describe('uiStore phone drawer state', () => {
  beforeEach(() => {
    useUiStore.setState({
      paletteOpen: true,
      inspectorOpen: true,
      bottomPanelOpen: true,
      phoneDrawer: null,
    });
  });

  it('defaults phoneDrawer to null', () => {
    expect(useUiStore.getState().phoneDrawer).toBeNull();
  });

  it('toggles drawers open, switches between them, and closes them', () => {
    const store = useUiStore.getState();

    store.togglePhoneDrawer('palette');
    expect(useUiStore.getState().phoneDrawer).toBe('palette');

    store.togglePhoneDrawer('palette');
    expect(useUiStore.getState().phoneDrawer).toBeNull();

    store.togglePhoneDrawer('palette');
    expect(useUiStore.getState().phoneDrawer).toBe('palette');

    store.togglePhoneDrawer('run');
    expect(useUiStore.getState().phoneDrawer).toBe('run');

    store.setPhoneDrawer(null);
    expect(useUiStore.getState().phoneDrawer).toBeNull();
  });

  it('never alters desktop panel flags when phone drawer changes', () => {
    useUiStore.setState({
      paletteOpen: false,
      inspectorOpen: true,
      bottomPanelOpen: false,
      phoneDrawer: null,
    });

    const store = useUiStore.getState();
    store.togglePhoneDrawer('palette');
    store.togglePhoneDrawer('inspector');
    store.togglePhoneDrawer('data');
    store.togglePhoneDrawer('more');
    store.setPhoneDrawer(null);

    const state = useUiStore.getState();
    expect(state.paletteOpen).toBe(false);
    expect(state.inspectorOpen).toBe(true);
    expect(state.bottomPanelOpen).toBe(false);
  });
});
