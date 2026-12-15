import type { Signal } from '@/engine';

function formatCoord(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return rounded.toString();
}

export function waveformWidth(sampleCount: number, stepWidth: number): number {
  return sampleCount * stepWidth;
}

/**
 * Builds ONE SVG path string for a digital waveform.
 * High (1) is at y = padding; Low (0) is at y = height - padding.
 * Transitions between different consecutive sample values occur as vertical V lines
 * at sample boundaries. Consecutive equal values are merged into a single horizontal H line.
 */
export function waveformPath(
  values: readonly Signal[],
  stepWidth: number,
  height: number,
  padding: number,
): string {
  if (values.length === 0) {
    return '';
  }

  const yHigh = padding;
  const yLow = height - padding;
  const getY = (v: Signal) => (v === 1 ? yHigh : yLow);

  interface Run {
    value: Signal;
    endIndex: number;
  }

  const runs: Run[] = [];
  let currentVal = values[0] ?? 0;
  let endIndex = 1;

  for (let i = 1; i < values.length; i++) {
    const v = values[i] ?? 0;
    if (v === currentVal) {
      endIndex = i + 1;
    } else {
      runs.push({ value: currentVal, endIndex });
      currentVal = v;
      endIndex = i + 1;
    }
  }
  runs.push({ value: currentVal, endIndex });

  const firstRun = runs[0]!;
  let d = `M 0 ${formatCoord(getY(firstRun.value))} H ${formatCoord(firstRun.endIndex * stepWidth)}`;

  for (let i = 1; i < runs.length; i++) {
    const run = runs[i]!;
    d += ` V ${formatCoord(getY(run.value))} H ${formatCoord(run.endIndex * stepWidth)}`;
  }

  return d;
}
