import { useCallback, useEffect, useRef } from 'react';
import { isLongPress } from '@/lib/touchEdit';

interface PressState {
  pointerId: number;
  startX: number;
  startY: number;
  startTime: number;
  maxMoved: number;
}

const LONG_PRESS_MS = 450;
const MAX_MOVE_PX = 10;

export function usePaneLongPress(enabled: boolean, onLongPress: () => void) {
  const timerRef = useRef<number | null>(null);
  const pressRef = useRef<PressState | null>(null);
  const activePointersRef = useRef<Set<number>>(new Set());
  const firedRef = useRef(false);
  const callbackRef = useRef(onLongPress);

  useEffect(() => {
    callbackRef.current = onLongPress;
  }, [onLongPress]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    pressRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      if (!enabled) return;
      activePointersRef.current.add(event.pointerId);

      if (activePointersRef.current.size > 1 || !event.isPrimary || event.button !== 0) {
        clearTimer();
        return;
      }

      const target = event.target;
      if (!(target instanceof Element) || !target.closest('.react-flow__pane')) {
        return;
      }

      clearTimer();
      firedRef.current = false;
      pressRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startTime: Date.now(),
        maxMoved: 0,
      };

      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        const current = pressRef.current;
        pressRef.current = null;
        if (!current) return;
        if (
          isLongPress(current.startTime, Date.now(), current.maxMoved, LONG_PRESS_MS, MAX_MOVE_PX)
        ) {
          firedRef.current = true;
          callbackRef.current();
        }
      }, LONG_PRESS_MS);
    },
    [clearTimer, enabled],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      const current = pressRef.current;
      if (!current || current.pointerId !== event.pointerId) return;

      const moved = Math.hypot(event.clientX - current.startX, event.clientY - current.startY);
      if (moved > current.maxMoved) {
        current.maxMoved = moved;
      }
      if (moved > MAX_MOVE_PX) {
        clearTimer();
      }
    },
    [clearTimer],
  );

  const endPointer = useCallback(
    (event: React.PointerEvent) => {
      activePointersRef.current.delete(event.pointerId);
      if (pressRef.current?.pointerId === event.pointerId) {
        clearTimer();
      }
    },
    [clearTimer],
  );

  const consumeLongPressFlag = useCallback(() => {
    if (!firedRef.current) return false;
    firedRef.current = false;
    return true;
  }, []);

  return {
    consumeLongPressFlag,
    onPointerDown,
    onPointerMove,
    onPointerUp: endPointer,
    onPointerCancel: endPointer,
  };
}
