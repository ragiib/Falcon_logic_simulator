export function genericLabelPadding(
  leftLabels: readonly string[],
  rightLabels: readonly string[],
): { left: number; right: number } {
  const maxLeft = leftLabels.reduce((max, label) => Math.max(max, label.length), 0);
  const maxRight = rightLabels.reduce((max, label) => Math.max(max, label.length), 0);

  return {
    left: Math.min(44, Math.max(20, maxLeft * 6 + 14)),
    right: Math.min(44, Math.max(20, maxRight * 6 + 14)),
  };
}
