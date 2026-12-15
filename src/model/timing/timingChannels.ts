import type { Circuit } from '@/model/types';

export type ChannelKind = 'input' | 'clock' | 'output';

export interface TimingChannel {
  componentId: string;
  name: string;
  kind: ChannelKind;
}

/**
 * Derives a stable, sorted list of timing channels from the circuit.
 * Order: all inputs and clocks together FIRST (sorted by y, x, then circuit order),
 * then all outputs (sorted by y, x, then circuit order).
 * Names: trimmed label if non-empty, otherwise IN1/CLK1/OUT1 numbered within kind.
 * Duplicates get ' (2)', ' (3)' suffixes.
 */
export function deriveChannels(circuit: Circuit): TimingChannel[] {
  const filteredWithIndex = circuit.components
    .map((comp, idx) => ({ comp, idx }))
    .filter(
      ({ comp }) =>
        comp.type === 'inputSwitch' || comp.type === 'clock' || comp.type === 'outputLed',
    );

  if (filteredWithIndex.length === 0) {
    return [];
  }

  // Group 0: inputs and clocks; Group 1: outputs
  filteredWithIndex.sort((a, b) => {
    const groupA = a.comp.type === 'outputLed' ? 1 : 0;
    const groupB = b.comp.type === 'outputLed' ? 1 : 0;
    if (groupA !== groupB) {
      return groupA - groupB;
    }

    const posA = a.comp.position ?? { x: 0, y: 0 };
    const posB = b.comp.position ?? { x: 0, y: 0 };
    if (posA.y !== posB.y) {
      return posA.y - posB.y;
    }
    if (posA.x !== posB.x) {
      return posA.x - posB.x;
    }
    return a.idx - b.idx;
  });

  let inCount = 0;
  let clkCount = 0;
  let outCount = 0;

  const rawList: Array<{ componentId: string; rawName: string; kind: ChannelKind }> = [];

  for (const { comp } of filteredWithIndex) {
    let kind: ChannelKind;
    let defaultName: string;

    if (comp.type === 'inputSwitch') {
      kind = 'input';
      inCount++;
      defaultName = `IN${inCount}`;
    } else if (comp.type === 'clock') {
      kind = 'clock';
      clkCount++;
      defaultName = `CLK${clkCount}`;
    } else {
      kind = 'output';
      outCount++;
      defaultName = `OUT${outCount}`;
    }

    const trimmed = comp.label?.trim();
    const rawName = trimmed && trimmed.length > 0 ? trimmed : defaultName;
    rawList.push({ componentId: comp.id, rawName, kind });
  }

  const used = new Set<string>();
  const result: TimingChannel[] = [];

  for (const item of rawList) {
    let name = item.rawName;
    if (used.has(name)) {
      let counter = 2;
      let candidate = `${name} (${counter})`;
      while (used.has(candidate)) {
        counter++;
        candidate = `${name} (${counter})`;
      }
      name = candidate;
    }
    used.add(name);
    result.push({ componentId: item.componentId, name, kind: item.kind });
  }

  return result;
}

/**
 * Signature string representing the current channel identity and ordering.
 */
export function channelsKey(channels: readonly TimingChannel[]): string {
  return channels.map((c) => `${c.componentId}|${c.name}|${c.kind}`).join(';');
}
