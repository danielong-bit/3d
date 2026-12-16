import { ZoneId } from '../data/worldMap';
import { EquippedMap } from '../data/itemsAndEquipment';

export type EndingId = 'true_dawn' | 'normal_burn' | 'bad_bliss';

export interface EndingArchiveInfo {
  id: EndingId;
  code: string;
  title: string;
  subtitle: string;
  badgeText: string;
  hint: string;
}

export const ENDING_CATALOG: Record<EndingId, EndingArchiveInfo> = {
  true_dawn: {
    id: 'true_dawn',
    code: '真结局',
    title: '明灯破梦',
    subtitle: '一盏明灯照迷梦，人间烟火渡归途',
    badgeText: '真 · 明灯破梦',
    hint: '集齐智净三线索 + ≥6 则《灵佛烟火志》 + 阳火与心智尚存，并在终局以经义与烟火破执。',
  },
  normal_burn: {
    id: 'normal_burn',
    code: '普通结局',
    title: '燃尽旧梦',
    subtitle: '焚壳逃离浓雾镇，心结未解又逢新梦',
    badgeText: '普 · 燃尽旧梦',
    hint: '未集齐 6 则烟火记忆，或在终局选择强行焚毁佛腹核心逃生。',
  },
  bad_bliss: {
    id: 'bad_bliss',
    code: '坏结局',
    title: '长留极乐',
    subtitle: '晴空常在无忧愁，青白笑颜迎新客',
    badgeText: '坏 · 长留极乐',
    hint: '在大雄宝殿终战阳火/心智归零，或于怪物第二问蛊惑时选择许愿长留。',
  },
};

export interface ProgressSaveData {
  version: 1;
  savedAt: number;
  currentAct: number;
  bloodSeals: number;
  templeStage: number;
  weather: 'sunny' | 'rain' | 'ash';
  hp: number;
  yang: number;
  sanity: number;
  inventoryIds: string[];
  consumables: Record<string, number>;
  quickConsumableSlots: (string | null)[];
  coins: number;
  hellNotes: number;
  ownedEquipmentIds: string[];
  equipped: EquippedMap;
  seenNpcStages: Record<string, number[]>;
  claimedChoiceKeys: string[];
  collectedWarmthIds: string[];
  discoveredZones: ZoneId[];
  currentZone: ZoneId;
  schoolIronGateUnlocked: boolean;
  templeCenserLit: boolean;
  solvedPuzzles: string[];
  bossDefeated: boolean;
}

export interface GlobalMetaData {
  version: 1;
  discoveredZones: ZoneId[];
  collectedWarmthIds: string[];
  seenNpcStages: Record<string, number[]>;
  unlockedEndings: EndingId[];
  endingTimestamps: Partial<Record<EndingId, number>>;
  totalClears: number;
  masterVolume: number;
  isMuted: boolean;
}

const PROGRESS_KEY = 'mingdengzhuan_progress_save_v1';
const LEGACY_PROGRESS_KEY = 'mingdengzhuan_lingfo_save_v3';
const GLOBAL_META_KEY = 'mingdengzhuan_global_meta_v1';

export const DEFAULT_GLOBAL_META: GlobalMetaData = {
  version: 1,
  discoveredZones: ['zone_9_archway', 'zone_1_street'],
  collectedWarmthIds: [],
  seenNpcStages: {},
  unlockedEndings: [],
  endingTimestamps: {},
  totalClears: 0,
  masterVolume: 0.72,
  isMuted: false,
};

export function hasProgressSave(): boolean {
  try {
    return Boolean(
      window.localStorage.getItem(PROGRESS_KEY) ||
        window.localStorage.getItem(LEGACY_PROGRESS_KEY)
    );
  } catch {
    return false;
  }
}

export function loadProgressSave(): Partial<ProgressSaveData> | null {
  try {
    const raw =
      window.localStorage.getItem(PROGRESS_KEY) ??
      window.localStorage.getItem(LEGACY_PROGRESS_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<ProgressSaveData>;
  } catch {
    return null;
  }
}

export function saveProgressSave(data: Omit<ProgressSaveData, 'version' | 'savedAt'>): ProgressSaveData | null {
  try {
    const payload: ProgressSaveData = {
      ...data,
      version: 1,
      savedAt: Date.now(),
    };
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(payload));
    return payload;
  } catch {
    return null;
  }
}

export function clearProgressSave(): void {
  try {
    window.localStorage.removeItem(PROGRESS_KEY);
    window.localStorage.removeItem(LEGACY_PROGRESS_KEY);
  } catch {
    // ignore storage quota / privacy errors
  }
}

export function loadGlobalMeta(): GlobalMetaData {
  try {
    const raw = window.localStorage.getItem(GLOBAL_META_KEY);
    if (!raw) return { ...DEFAULT_GLOBAL_META };
    const parsed = JSON.parse(raw) as Partial<GlobalMetaData>;
    return {
      ...DEFAULT_GLOBAL_META,
      ...parsed,
      discoveredZones: Array.isArray(parsed.discoveredZones)
        ? parsed.discoveredZones
        : DEFAULT_GLOBAL_META.discoveredZones,
      collectedWarmthIds: Array.isArray(parsed.collectedWarmthIds)
        ? parsed.collectedWarmthIds
        : [],
      seenNpcStages: parsed.seenNpcStages ?? {},
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      endingTimestamps: parsed.endingTimestamps ?? {},
    };
  } catch {
    return { ...DEFAULT_GLOBAL_META };
  }
}

export function saveGlobalMeta(meta: GlobalMetaData): void {
  try {
    window.localStorage.setItem(GLOBAL_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function mergeRunIntoGlobalMeta(run: {
  discoveredZones: ZoneId[];
  collectedWarmthIds: string[];
  seenNpcStages: Record<string, number[]>;
}): GlobalMetaData {
  const cur = loadGlobalMeta();
  const zoneSet = new Set<ZoneId>([...cur.discoveredZones, ...run.discoveredZones]);
  const warmthSet = new Set<string>([...cur.collectedWarmthIds, ...run.collectedWarmthIds]);

  const mergedNpc: Record<string, number[]> = { ...cur.seenNpcStages };
  Object.entries(run.seenNpcStages).forEach(([npcId, stages]) => {
    const prev = mergedNpc[npcId] ?? [];
    const set = new Set<number>([...prev, ...stages]);
    mergedNpc[npcId] = Array.from(set).sort();
  });

  const next: GlobalMetaData = {
    ...cur,
    discoveredZones: Array.from(zoneSet),
    collectedWarmthIds: Array.from(warmthSet),
    seenNpcStages: mergedNpc,
  };
  saveGlobalMeta(next);
  return next;
}

export function recordUnlockedEnding(endingId: EndingId): GlobalMetaData {
  const cur = loadGlobalMeta();
  const nextEndings = cur.unlockedEndings.includes(endingId)
    ? cur.unlockedEndings
    : [...cur.unlockedEndings, endingId];
  const next: GlobalMetaData = {
    ...cur,
    unlockedEndings: nextEndings,
    endingTimestamps: {
      ...cur.endingTimestamps,
      [endingId]: cur.endingTimestamps[endingId] ?? Date.now(),
    },
    totalClears: cur.totalClears + 1,
  };
  saveGlobalMeta(next);
  return next;
}

export function updateAudioPreferences(masterVolume: number, isMuted: boolean): GlobalMetaData {
  const cur = loadGlobalMeta();
  const next: GlobalMetaData = {
    ...cur,
    masterVolume,
    isMuted,
  };
  saveGlobalMeta(next);
  return next;
}

export function formatSaveTimestamp(ts?: number): string {
  if (!ts) return '刚刚';
  try {
    const d = new Date(ts);
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '刚刚';
  }
}
