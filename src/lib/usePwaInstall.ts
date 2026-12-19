import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice?: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaInstallState {
  promptEvent: BeforeInstallPromptEvent | null;
  canInstall: boolean;
}

export type PwaInstallAction =
  | { type: 'prompt_captured'; event: BeforeInstallPromptEvent }
  | { type: 'installed' }
  | { type: 'prompt_consumed' };

export const INITIAL_PWA_INSTALL_STATE: PwaInstallState = {
  promptEvent: null,
  canInstall: false,
};

export function pwaInstallReducer(
  state: PwaInstallState,
  action: PwaInstallAction,
): PwaInstallState {
  switch (action.type) {
    case 'prompt_captured':
      return {
        promptEvent: action.event,
        canInstall: true,
      };
    case 'installed':
    case 'prompt_consumed':
      return INITIAL_PWA_INSTALL_STATE;
    default:
      return state;
  }
}

export async function triggerPwaInstall(
  state: PwaInstallState,
): Promise<{ nextState: PwaInstallState; invoked: boolean }> {
  if (!state.promptEvent) {
    return { nextState: state, invoked: false };
  }
  const event = state.promptEvent;
  const nextState = pwaInstallReducer(state, { type: 'prompt_consumed' });
  try {
    await event.prompt();
  } catch {
    // Ignore browser prompt errors; event is already consumed.
  }
  return { nextState, invoked: true };
}

export function usePwaInstall(): { canInstall: boolean; install: () => Promise<void> } {
  const [state, setState] = useState<PwaInstallState>(INITIAL_PWA_INSTALL_STATE);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setState((prev) =>
        pwaInstallReducer(prev, {
          type: 'prompt_captured',
          event: event as BeforeInstallPromptEvent,
        }),
      );
    };

    const handleAppInstalled = () => {
      setState((prev) => pwaInstallReducer(prev, { type: 'installed' }));
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    const result = await triggerPwaInstall(state);
    if (result.invoked) {
      setState(result.nextState);
    }
  }, [state]);

  return { canInstall: state.canInstall, install };
}
