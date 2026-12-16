import {
  type ChipDefinition,
  chipIdOf,
  getChipDefinition,
  isChipType,
  registerChip,
  registerChips,
} from '@/engine';
import { areChipsEqual } from '@/model/chipUsage';
import { chipDefinitionSchema } from '@/model/schema';
import type { StorageLike, StorageResult } from '@/store/circuitLibrary';

export const CHIP_LIBRARY_KEY = 'logicsim:chips:v1';
const MAX_STORED_CHIPS = 200;

export interface ChipSummary {
  id: string;
  name: string;
  inputs: number;
  outputs: number;
  savedAt: number;
}

interface StoredChipEntry {
  savedAt: number;
  chip: ChipDefinition;
}

interface ChipLibraryPayload {
  version: number;
  entries: Record<string, StoredChipEntry>;
}

function readChipLibraryRaw(storage: StorageLike): {
  entries: Record<string, StoredChipEntry>;
  totalCount: number;
} {
  try {
    const raw = storage.getItem(CHIP_LIBRARY_KEY);
    if (!raw) {
      return { entries: {}, totalCount: 0 };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { entries: {}, totalCount: 0 };
    }
    const record = parsed as Record<string, unknown>;
    if (
      record.version !== 1 ||
      !record.entries ||
      typeof record.entries !== 'object' ||
      Array.isArray(record.entries)
    ) {
      return { entries: {}, totalCount: 0 };
    }

    const rawEntries = record.entries as Record<string, unknown>;
    const validEntries: Record<string, StoredChipEntry> = {};
    const keys = Object.keys(rawEntries);

    for (const key of keys) {
      const entry = rawEntries[key];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const e = entry as Record<string, unknown>;
      if (typeof e.savedAt !== 'number' || !Number.isFinite(e.savedAt)) continue;
      const parsedChip = chipDefinitionSchema.safeParse(e.chip);
      if (!parsedChip.success) continue;
      validEntries[key] = {
        savedAt: e.savedAt,
        chip: parsedChip.data,
      };
    }

    return { entries: validEntries, totalCount: keys.length };
  } catch {
    return { entries: {}, totalCount: 0 };
  }
}

function sortChipsByDependencies(chips: readonly ChipDefinition[]): ChipDefinition[] {
  const byId = new Map<string, ChipDefinition>();
  for (const chip of chips) {
    byId.set(chip.id, chip);
  }

  const visited = new Set<string>();
  const ordered: ChipDefinition[] = [];

  function visit(chip: ChipDefinition): void {
    if (visited.has(chip.id)) return;
    visited.add(chip.id);

    for (const inner of chip.components) {
      if (isChipType(inner.type)) {
        const dep = byId.get(chipIdOf(inner.type));
        if (dep) {
          visit(dep);
        }
      }
    }

    ordered.push(chip);
  }

  for (const chip of chips) {
    visit(chip);
  }

  return ordered;
}

function collectRegisteredDependencies(chip: ChipDefinition): ChipDefinition[] {
  const visited = new Set<string>([chip.id]);
  const deps: ChipDefinition[] = [];

  function walk(current: ChipDefinition): void {
    for (const inner of current.components) {
      if (!isChipType(inner.type)) continue;
      const depId = chipIdOf(inner.type);
      if (visited.has(depId)) continue;
      visited.add(depId);
      const dep = getChipDefinition(depId);
      if (!dep) continue;
      walk(dep);
      deps.push(dep);
    }
  }

  walk(chip);
  return deps;
}

export function loadAllChips(storage: StorageLike): ChipDefinition[] {
  const { entries } = readChipLibraryRaw(storage);
  const storedChips = Object.values(entries).map((e) => e.chip);
  if (storedChips.length === 0) {
    return [];
  }

  registerChips(storedChips);

  const validChips: ChipDefinition[] = [];
  for (const chip of storedChips) {
    const registered = getChipDefinition(chip.id);
    if (registered && areChipsEqual(registered, chip)) {
      validChips.push(chip);
    }
  }

  return sortChipsByDependencies(validChips);
}

export function listChips(storage: StorageLike): ChipSummary[] {
  const { entries } = readChipLibraryRaw(storage);
  const validChips = loadAllChips(storage);

  const summaries: ChipSummary[] = validChips.map((chip) => ({
    id: chip.id,
    name: chip.name,
    inputs: chip.inputs.length,
    outputs: chip.outputs.length,
    savedAt: entries[chip.id]?.savedAt ?? 0,
  }));

  return summaries.sort((a, b) => b.savedAt - a.savedAt);
}

export function saveChip(
  storage: StorageLike,
  chip: ChipDefinition,
  now: number = Date.now(),
): StorageResult<{ id: string }> {
  const reg = registerChip(chip);
  if (!reg.ok) {
    return { ok: false, error: reg.error };
  }

  const { entries } = readChipLibraryRaw(storage);
  const deps = collectRegisteredDependencies(chip);
  const toStore = [...deps, chip];

  const newEntriesCount = toStore.filter((item) => entries[item.id] === undefined).length;
  if (Object.keys(entries).length + newEntriesCount > MAX_STORED_CHIPS) {
    return { ok: false, error: 'The chip library is full (200 chips). Delete some chips first.' };
  }

  for (const dep of deps) {
    if (entries[dep.id] === undefined) {
      entries[dep.id] = { savedAt: now, chip: dep };
    }
  }
  entries[chip.id] = { savedAt: now, chip };

  const payload: ChipLibraryPayload = {
    version: 1,
    entries,
  };

  try {
    storage.setItem(CHIP_LIBRARY_KEY, JSON.stringify(payload));
    return { ok: true, id: chip.id };
  } catch {
    return { ok: false, error: 'Could not save: storage is full or unavailable' };
  }
}

export function deleteChip(storage: StorageLike, id: string): StorageResult<{}> {
  const { entries } = readChipLibraryRaw(storage);
  if (!entries[id]) {
    return { ok: false, error: 'Chip not found' };
  }

  delete entries[id];

  const payload: ChipLibraryPayload = {
    version: 1,
    entries,
  };

  try {
    storage.setItem(CHIP_LIBRARY_KEY, JSON.stringify(payload));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not save: storage is full or unavailable' };
  }
}

export function registerStoredChips(storage: StorageLike): {
  registered: number;
  skipped: number;
} {
  const { totalCount } = readChipLibraryRaw(storage);
  const validChips = loadAllChips(storage);
  return {
    registered: validChips.length,
    skipped: Math.max(0, totalCount - validChips.length),
  };
}
