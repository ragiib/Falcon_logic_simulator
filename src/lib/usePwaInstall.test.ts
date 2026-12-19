import { describe, expect, it, vi } from 'vitest';
import {
  type BeforeInstallPromptEvent,
  INITIAL_PWA_INSTALL_STATE,
  pwaInstallReducer,
  triggerPwaInstall,
} from '@/lib/usePwaInstall';

function createFakePromptEvent(
  promptImpl = vi.fn(async () => undefined),
): BeforeInstallPromptEvent {
  return {
    prompt: promptImpl,
  } as unknown as BeforeInstallPromptEvent;
}

describe('pwaInstallReducer and triggerPwaInstall', () => {
  it('captures beforeinstallprompt event and sets canInstall to true', () => {
    const event = createFakePromptEvent();
    const next = pwaInstallReducer(INITIAL_PWA_INSTALL_STATE, {
      type: 'prompt_captured',
      event,
    });

    expect(next.canInstall).toBe(true);
    expect(next.promptEvent).toBe(event);
  });

  it('resets state on appinstalled', () => {
    const event = createFakePromptEvent();
    const captured = pwaInstallReducer(INITIAL_PWA_INSTALL_STATE, {
      type: 'prompt_captured',
      event,
    });
    const reset = pwaInstallReducer(captured, { type: 'installed' });

    expect(reset.canInstall).toBe(false);
    expect(reset.promptEvent).toBeNull();
  });

  it('does nothing when install is triggered without a captured event', async () => {
    const result = await triggerPwaInstall(INITIAL_PWA_INSTALL_STATE);

    expect(result.invoked).toBe(false);
    expect(result.nextState.canInstall).toBe(false);
    expect(result.nextState.promptEvent).toBeNull();
  });

  it('calls prompt() and clears stored event when triggered with a captured event', async () => {
    const promptSpy = vi.fn(async () => undefined);
    const event = createFakePromptEvent(promptSpy);
    const captured = pwaInstallReducer(INITIAL_PWA_INSTALL_STATE, {
      type: 'prompt_captured',
      event,
    });

    const result = await triggerPwaInstall(captured);

    expect(promptSpy).toHaveBeenCalledTimes(1);
    expect(result.invoked).toBe(true);
    expect(result.nextState.canInstall).toBe(false);
    expect(result.nextState.promptEvent).toBeNull();
  });
});
