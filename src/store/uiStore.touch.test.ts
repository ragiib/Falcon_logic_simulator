import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store/uiStore';

describe('uiStore touch editing state', () => {
  beforeEach(() => {
    useUiStore.setState({
      paletteOpen: true,
      inspectorOpen: true,
      bottomPanelOpen: true,
      phoneDrawer: null,
      armedPart: null,
      touchMode: 'normal',
      pendingConnectionSource: null,
    });
  });

  it('defaults touch state cleanly', () => {
    const state = useUiStore.getState();
    expect(state.armedPart).toBeNull();
    expect(state.touchMode).toBe('normal');
    expect(state.pendingConnectionSource).toBeNull();
  });

  it('arms, disarms on the same id, and switches on another id', () => {
    const store = useUiStore.getState();

    store.toggleArmedPart('and');
    expect(useUiStore.getState().armedPart).toBe('and');

    store.toggleArmedPart('and');
    expect(useUiStore.getState().armedPart).toBeNull();

    store.toggleArmedPart('and');
    store.toggleArmedPart('or');
    expect(useUiStore.getState().armedPart).toBe('or');
  });

  it('keeps placing, wiring, and select mode mutually exclusive', () => {
    const store = useUiStore.getState();

    store.setArmedPart('and');
    store.setPendingConnectionSource('c1:out');
    expect(useUiStore.getState().pendingConnectionSource).toBe('c1:out');
    expect(useUiStore.getState().armedPart).toBeNull();

    store.toggleArmedPart('or');
    expect(useUiStore.getState().armedPart).toBe('or');
    expect(useUiStore.getState().pendingConnectionSource).toBeNull();

    store.setTouchMode('select');
    expect(useUiStore.getState().touchMode).toBe('select');
    expect(useUiStore.getState().armedPart).toBeNull();
    expect(useUiStore.getState().pendingConnectionSource).toBeNull();
  });

  it('clears touch state via clearTouchState without affecting layout flags', () => {
    useUiStore.setState({
      paletteOpen: false,
      inspectorOpen: true,
      bottomPanelOpen: false,
      phoneDrawer: 'palette',
    });

    const store = useUiStore.getState();
    store.setArmedPart('nand');
    store.setTouchMode('select');
    store.setPendingConnectionSource('c2:out');
    store.clearTouchState();

    const state = useUiStore.getState();
    expect(state.armedPart).toBeNull();
    expect(state.touchMode).toBe('normal');
    expect(state.pendingConnectionSource).toBeNull();
    expect(state.paletteOpen).toBe(false);
    expect(state.inspectorOpen).toBe(true);
    expect(state.bottomPanelOpen).toBe(false);
    expect(state.phoneDrawer).toBe('palette');
  });
});
