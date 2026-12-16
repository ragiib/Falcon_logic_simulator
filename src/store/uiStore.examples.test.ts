import { beforeEach, describe, expect, it } from 'vitest';
import { useUiStore } from '@/store/uiStore';

describe('uiStore examples modal', () => {
  beforeEach(() => {
    useUiStore.setState({ examplesOpen: false });
  });

  it('toggles examplesOpen via openExamples and closeExamples', () => {
    expect(useUiStore.getState().examplesOpen).toBe(false);

    useUiStore.getState().openExamples();
    expect(useUiStore.getState().examplesOpen).toBe(true);

    useUiStore.getState().closeExamples();
    expect(useUiStore.getState().examplesOpen).toBe(false);
  });
});
