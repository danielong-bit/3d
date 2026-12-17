import { ZoneId, ZONE_BY_ID } from '../data/worldMap';
import { EquippedMap, INITIAL_EQUIPPED, EQUIPMENT_CATALOG, CONSUMABLE_CATALOG } from '../data/itemsAndEquipment';

export type EndingId = 'true_dawn' | 'normal_burn' | 'bad_bliss';

export interface EndingArchiveInfo {
  id: EndingId; code: string; title: string; subtitle: string; badgeText: string; hint: string;
}

export const ENDING_CATALOG: Record<EndingId, EndingArchiveInfo> = {
  true_dawn: {
    id: 'true_dawn', code: '真结局', title: '明灯破梦', subtitle: '一盏明灯照迷梦，人间烟火渡归途',
    badgeText: '真 · 明灯破梦', hint: '集齐智净三线索 + ≥6 则《灵佛烟火志》 + 阳火与心智尚存，并在终局以经义与烟火破执。',
  },
  normal_burn: {
    id: 'normal_burn', code: '普通结局', title: '燃尽旧梦', subtitle: '焚壳逃离浓雾镇，心结未解又逢新梦',
    badgeText: '普 · 燃尽旧梦', hint: '未集齐 6 则烟火记忆，或在终局选择强行焚毁佛腹核心逃生。',
  },
  bad_bliss: {
    id: 'bad_bliss', code: '坏结局', title: '长留极乐', subtitle: '晴空常在无忧愁，青白笑颜迎新客',
    badgeText: '坏 · 长留极乐', hint: '在大雄宝殿终战阳火/心智归零，或于怪物第二问蛊惑时选择许愿长留。',
  },
};

export const SAVE_VERSION = 2;
export interface ProgressSaveData {
  version: typeof SAVE_VERSION; savedAt: number; currentAct: number; bloodSeals: number; templeStage: number;
  weather: 'sunny' | 'rain' | 'ash'; hp: number; yang: number; sanity: number;
  inventoryIds: string[]; consumables: Record<string, number>; quickConsumableSlots: (string | null)[];
  coins: number; hellNotes: number; ownedEquipmentIds: string[]; equipped: EquippedMap;
  seenNpcStages: Record<string, number[]>; claimedChoiceKeys: string[]; collectedWarmthIds: string[];
  discoveredZones: ZoneId[]; currentZone: ZoneId;
  schoolIronGateUnlocked: boolean; templeCenserLit: boolean; solvedPuzzles: string[]; bossDefeated: boolean;
}

export interface GlobalMetaData {
  version: 1; discoveredZones: ZoneId[]; collectedWarmthIds: string[]; seenNpcStages: Record<string, number[]>;
  unlockedEndings: EndingId[]; endingTimestamps: Partial<Record<EndingId, number>>;
  totalClears: number; masterVolume: number; isMuted: boolean;
}

const PROGRESS_KEY = 'mingdengzhuan_progress_save_v1';
const LEGACY_PROGRESS_KEY = 'mingdengzhuan_lingfo_save_v3';
const GLOBAL_META_KEY = 'mingdengzhuan_global_meta_v1';

export const DEFAULT_GLOBAL_META: GlobalMetaData = {
  version: 1, discoveredZones: ['zone_9_archway', 'zone_1_street'], collectedWarmthIds: [],
  seenNpcStages: {}, unlockedEndings: [], endingTimestamps: {}, totalClears: 0, masterVolume: 0.72, isMuted: false,
};

const isDict = (v: unknown): v is Record<string, any> => v !== null && typeof v === 'object' && !Array.isArray(v);
const uniqStrs = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []);
const isZone = (v: unknown): v is ZoneId => typeof v === 'string' && Object.hasOwn(ZONE_BY_ID, v);
const isEnding = (v: unknown): v is EndingId => typeof v === 'string' && Object.hasOwn(ENDING_CATALOG, v);
const sanitizeStages = (v: unknown): Record<string, number[]> =>
  !isDict(v) ? {} : Object.fromEntries(
    Object.entries(v)
      .filter((e): e is [string, unknown[]] => e[0].startsWith('npc_') && Array.isArray(e[1]))
      .map(([k, a]) => [k, [...new Set(a.filter((n): n is number => n === 0 || n === 1 || n === 2))].sort((x, y) => x - y)])
  );
const storage = () => (typeof globalThis !== 'undefined' && 'localStorage' in globalThis ? globalThis.localStorage : null);

export function hasProgressSave(): boolean { return !!loadProgressSave(); }

export function loadProgressSave(): Partial<ProgressSaveData> | null {
  const ls = storage();
  if (!ls) return null;
  for (const key of [PROGRESS_KEY, LEGACY_PROGRESS_KEY]) {
    try {
      const raw = ls.getItem(key);
      if (!raw) continue;
      const p = JSON.parse(raw);
      if (!isDict(p) || (!Number.isFinite(p.currentAct) && !isZone(p.currentZone) && !Array.isArray(p.inventoryIds))) continue;
      const out: Partial<ProgressSaveData> = { version: SAVE_VERSION, currentAct: 1, currentZone: 'zone_9_archway' };
      const bounds: [keyof ProgressSaveData, number, number][] = [
        ['currentAct', 1, 5], ['bloodSeals', 0, 3], ['templeStage', 0, 2], ['hp', 0, 999], ['yang', 0, 999],
        ['sanity', 0, 100], ['savedAt', 0, 8640000000000000], ['coins', 0, 9999999], ['hellNotes', 0, 9999999],
      ];
      for (const [k, min, max] of bounds) {
        if (Number.isFinite(p[k])) (out as Record<string, unknown>)[k] = Math.max(min, Math.min(max, Math.floor(p[k])));
      }
      if (isZone(p.currentZone)) out.currentZone = p.currentZone;
      if (p.weather === 'sunny' || p.weather === 'rain' || p.weather === 'ash') out.weather = p.weather;
      for (const k of ['bossDefeated', 'templeCenserLit', 'schoolIronGateUnlocked'] as const) {
        if (typeof p[k] === 'boolean') out[k] = p[k];
      }
      for (const k of ['inventoryIds', 'solvedPuzzles', 'collectedWarmthIds', 'claimedChoiceKeys'] as const) {
        if (Array.isArray(p[k])) out[k] = uniqStrs(p[k]);
      }
      if (Array.isArray(p.ownedEquipmentIds)) out.ownedEquipmentIds = uniqStrs(p.ownedEquipmentIds).filter((k) => Object.hasOwn(EQUIPMENT_CATALOG, k));
      if (Array.isArray(p.discoveredZones)) out.discoveredZones = uniqStrs(p.discoveredZones).filter(isZone);
      out.seenNpcStages = sanitizeStages(p.seenNpcStages);
      if (isDict(p.consumables)) {
        out.consumables = Object.fromEntries(
          Object.entries(p.consumables).filter(([k, v]) => Object.hasOwn(CONSUMABLE_CATALOG, k) && Number.isSafeInteger(v) && (v as number) >= 0)
        ) as Record<string, number>;
      }
      if (Array.isArray(p.quickConsumableSlots)) {
        out.quickConsumableSlots = Array.from({ length: 4 }, (_, i) => {
          const k = p.quickConsumableSlots[i];
          return typeof k === 'string' && Object.hasOwn(CONSUMABLE_CATALOG, k) ? k : null;
        });
      }
      if (isDict(p.equipped)) {
        const ownedSet = out.ownedEquipmentIds ? new Set(out.ownedEquipmentIds) : null;
        const gear: EquippedMap = { ...INITIAL_EQUIPPED };
        for (const slot of Object.keys(gear) as (keyof EquippedMap)[]) {
          if (Object.hasOwn(p.equipped, slot)) {
            const k = p.equipped[slot];
            gear[slot] = typeof k === 'string' && EQUIPMENT_CATALOG[k]?.slot === slot && (!ownedSet || ownedSet.has(k)) ? k : null;
          } else if (ownedSet && gear[slot] && !ownedSet.has(gear[slot]!)) {
            gear[slot] = null;
          }
        }
        out.equipped = gear;
      }
      return out;
    } catch { continue; }
  }
  return null;
}

export function saveProgressSave(data: Omit<ProgressSaveData, 'version' | 'savedAt'>): ProgressSaveData | null {
  try {
    const payload: ProgressSaveData = { ...data, version: SAVE_VERSION, savedAt: Date.now() };
    storage()?.setItem(PROGRESS_KEY, JSON.stringify(payload));
    return payload;
  } catch { return null; }
}

export function clearProgressSave(): void {
  try { storage()?.removeItem(PROGRESS_KEY); storage()?.removeItem(LEGACY_PROGRESS_KEY); } catch { /* ignore */ }
}

export function loadGlobalMeta(): GlobalMetaData {
  try {
    const raw = storage()?.getItem(GLOBAL_META_KEY);
    if (!raw) return { ...DEFAULT_GLOBAL_META };
    const p = JSON.parse(raw);
    if (!isDict(p)) return { ...DEFAULT_GLOBAL_META };
    return {
      ...DEFAULT_GLOBAL_META,
      masterVolume: Number.isFinite(p.masterVolume) ? Math.min(1, Math.max(0, p.masterVolume)) : 0.72,
      isMuted: p.isMuted === true,
      totalClears: Number.isSafeInteger(p.totalClears) && p.totalClears >= 0 ? p.totalClears : 0,
      discoveredZones: Array.isArray(p.discoveredZones) ? uniqStrs(p.discoveredZones).filter(isZone) : DEFAULT_GLOBAL_META.discoveredZones,
      collectedWarmthIds: Array.isArray(p.collectedWarmthIds) ? uniqStrs(p.collectedWarmthIds) : [],
      seenNpcStages: sanitizeStages(p.seenNpcStages),
      unlockedEndings: Array.isArray(p.unlockedEndings) ? [...new Set(p.unlockedEndings.filter(isEnding))] : [],
      endingTimestamps: isDict(p.endingTimestamps)
        ? Object.fromEntries(Object.entries(p.endingTimestamps).filter(([k, v]) => isEnding(k) && Number.isFinite(v)))
        : {},
    };
  } catch { return { ...DEFAULT_GLOBAL_META }; }
}

export function saveGlobalMeta(meta: GlobalMetaData): void {
  try { storage()?.setItem(GLOBAL_META_KEY, JSON.stringify(meta)); } catch { /* ignore */ }
}

export function mergeRunIntoGlobalMeta(run: {
  discoveredZones: ZoneId[]; collectedWarmthIds: string[]; seenNpcStages: Record<string, number[]>;
}): GlobalMetaData {
  const cur = loadGlobalMeta();
  const mergedNpc: Record<string, number[]> = { ...cur.seenNpcStages };
  for (const [npcId, st] of Object.entries(run.seenNpcStages)) {
    mergedNpc[npcId] = [...new Set([...(mergedNpc[npcId] ?? []), ...st.filter((n) => n === 0 || n === 1 || n === 2)])].sort((a, b) => a - b);
  }
  const next: GlobalMetaData = {
    ...cur,
    discoveredZones: [...new Set([...cur.discoveredZones, ...run.discoveredZones])],
    collectedWarmthIds: [...new Set([...cur.collectedWarmthIds, ...run.collectedWarmthIds])],
    seenNpcStages: mergedNpc,
  };
  saveGlobalMeta(next);
  return next;
}

export function recordUnlockedEnding(endingId: EndingId): GlobalMetaData {
  const cur = loadGlobalMeta();
  const next: GlobalMetaData = {
    ...cur,
    unlockedEndings: cur.unlockedEndings.includes(endingId) ? cur.unlockedEndings : [...cur.unlockedEndings, endingId],
    endingTimestamps: { ...cur.endingTimestamps, [endingId]: cur.endingTimestamps[endingId] ?? Date.now() },
    totalClears: Math.max(0, cur.totalClears) + 1,
  };
  saveGlobalMeta(next);
  return next;
}

export function updateAudioPreferences(masterVolume: number, isMuted: boolean): GlobalMetaData {
  const next: GlobalMetaData = { ...loadGlobalMeta(), masterVolume: Number.isFinite(masterVolume) ? Math.min(1, Math.max(0, masterVolume)) : 0.72, isMuted };
  saveGlobalMeta(next);
  return next;
}

export function formatSaveTimestamp(ts?: number): string {
  if (!ts) return '刚刚';
  try {
    const d = new Date(ts), p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  } catch { return '刚刚'; }
}
