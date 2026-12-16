import { memo } from 'react';
import { BaseEdge, getBezierPath, getSmoothStepPath, getStraightPath } from '@xyflow/react';
import type { EdgeProps } from '@xyflow/react';
import { selectWireValue, useSimStore, useViewStore } from '@/store';

export const SignalEdge = memo(function SignalEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected = false,
  interactionWidth = 20,
}: EdgeProps) {
  const signal = useSimStore(selectWireValue(id));
  const wireStyle = useViewStore((state) => state.wireStyle);

  let edgePath: string;
  if (wireStyle === 'curve') {
    [edgePath] = getBezierPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    });
  } else if (wireStyle === 'straight') {
    [edgePath] = getStraightPath({
      sourceX,
      sourceY,
      targetX,
      targetY,
    });
  } else {
    [edgePath] = getSmoothStepPath({
      sourceX,
      sourceY,
      sourcePosition,
      targetX,
      targetY,
      targetPosition,
    });
  }

  const strokeColor = selected
    ? 'var(--color-accent)'
    : signal === 1
      ? 'var(--color-signal-high)'
      : 'var(--color-signal-low)';

  const strokeWidth = signal === 1 ? 3 : 2;

  return (
    <BaseEdge
      id={id}
      path={edgePath}
      interactionWidth={interactionWidth}
      style={{
        stroke: strokeColor,
        strokeWidth,
        transition: 'stroke 0.15s ease, stroke-width 0.15s ease',
      }}
    />
  );
});
