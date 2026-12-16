import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store/uiStore';

describe('uiStore chip dialog', () => {
  beforeEach(() => {
    useUiStore.setState({ chipDialogOpen: false });
  });

  it('toggles chipDialogOpen via openChipDialog and closeChipDialog', () => {
    expect(useUiStore.getState().chipDialogOpen).toBe(false);

    useUiStore.getState().openChipDialog();
    expect(useUiStore.getState().chipDialogOpen).toBe(true);

    useUiStore.getState().closeChipDialog();
    expect(useUiStore.getState().chipDialogOpen).toBe(false);
  });
});
