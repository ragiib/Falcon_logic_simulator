import { memo, useCallback } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { PinDirection } from '@/engine';
import { formatHandleKey, parseHandleKey } from '@/lib/touchEdit';
import { useIsPhoneLayout } from '@/lib/useIsPhoneLayout';
import { selectInputValue, selectPinValue, useSimStore } from '@/store';
import { useCircuitStore } from '@/store/circuitStore';
import { useToastStore } from '@/store/toastStore';
import { useUiStore } from '@/store/uiStore';

export interface SignalHandleProps {
  componentId: string;
  pinId: string;
  direction: PinDirection;
  position: Position;
  top: string;
  warning?: boolean;
  title?: string;
}

export const SignalHandle = memo(function SignalHandle({
  componentId,
  pinId,
  direction,
  position,
  top,
  warning = false,
  title,
}: SignalHandleProps) {
  const isPhone = useIsPhoneLayout();
  const handleKey = formatHandleKey(componentId, pinId);

  const signal = useSimStore(
    direction === 'output'
      ? selectPinValue(componentId, pinId)
      : selectInputValue(componentId, pinId),
  );
  const isPendingSource = useUiStore(
    (state) => isPhone && direction === 'output' && state.pendingConnectionSource === handleKey,
  );

  const handleTap = useCallback(
    (event: React.MouseEvent) => {
      const ui = useUiStore.getState();
      if (ui.touchMode === 'select') {
        return;
      }
      event.stopPropagation();

      const pending = ui.pendingConnectionSource;
      if (direction === 'output') {
        ui.setPendingConnectionSource(pending === handleKey ? null : handleKey);
        return;
      }

      if (pending === null) {
        return;
      }
      const source = parseHandleKey(pending);
      if (!source) {
        ui.setPendingConnectionSource(null);
        return;
      }
      const result = useCircuitStore.getState().addWire(source, { componentId, pinId });
      if (result.ok) {
        ui.setPendingConnectionSource(null);
      } else {
        useToastStore.getState().pushToast('error', result.reason || "Can't connect those pins");
      }
    },
    [componentId, direction, handleKey, pinId],
  );

  const isUnconnectedInput = warning && direction === 'input';

  const visualClass = isUnconnectedInput
    ? '!bg-surface-2 shadow-[inset_0_0_0_1.5px_var(--color-warning)]'
    : signal === 1
      ? '!bg-signal-high'
      : '!bg-signal-low';

  const pendingRingClass = isPendingSource
    ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface'
    : '';

  const phoneClickProps = isPhone ? { onClick: handleTap } : {};

  return (
    <Handle
      type={direction === 'output' ? 'source' : 'target'}
      position={position}
      id={pinId}
      isConnectable={true}
      style={{ top }}
      title={title}
      className={`!w-5 !h-5 !rounded-full !border-[5px] !border-solid !border-transparent !bg-clip-padding ${visualClass} ${pendingRingClass} hover:!bg-accent hover:shadow-none transition-colors cursor-crosshair`}
      {...phoneClickProps}
    />
  );
});
