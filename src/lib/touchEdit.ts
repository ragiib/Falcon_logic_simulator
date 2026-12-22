export type TouchMode = 'normal' | 'select';

export const TEMPLATE_PART_PREFIX = 'template:';

export function nextArmed(current: string | null, tapped: string): string | null {
  return current === tapped ? null : tapped;
}

export function toggleInSelection(selected: readonly string[], id: string): string[] {
  const result: string[] = [];
  let found = false;
  for (const item of selected) {
    if (item === id) {
      found = true;
      continue;
    }
    if (!result.includes(item)) {
      result.push(item);
    }
  }
  if (!found) {
    result.push(id);
  }
  return result;
}

export function isLongPress(
  downAt: number,
  now: number,
  movedPx: number,
  thresholdMs = 450,
  maxMovePx = 10,
): boolean {
  return now - downAt >= thresholdMs && movedPx <= maxMovePx;
}

export function formatHandleKey(componentId: string, pinId: string): string {
  return `${componentId}:${pinId}`;
}

export function parseHandleKey(key: string): { componentId: string; pinId: string } | null {
  const sep = key.lastIndexOf(':');
  if (sep <= 0 || sep >= key.length - 1) {
    return null;
  }
  return {
    componentId: key.slice(0, sep),
    pinId: key.slice(sep + 1),
  };
}

export function formatTemplatePart(templateId: string): string {
  return `${TEMPLATE_PART_PREFIX}${templateId}`;
}

export function parseArmedPart(
  armedPart: string,
): { kind: 'template'; id: string } | { kind: 'component'; type: string } {
  if (armedPart.startsWith(TEMPLATE_PART_PREFIX)) {
    return { kind: 'template', id: armedPart.slice(TEMPLATE_PART_PREFIX.length) };
  }
  return { kind: 'component', type: armedPart };
}
