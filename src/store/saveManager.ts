import { ZoneId,ZONE_BY_ID } from '../data/worldMap';
import { EquippedMap, INITIAL_EQUIPPED, EQUIPMENT_CATALOG, CONSUMABLE_CATALOG } from '../data/itemsAndEquipment';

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

export const SAVE_VERSION = 2;
export interface ProgressSaveData {
  version: typeof SAVE_VERSION;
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

const dict=(v:unknown):v is Record<string,any>=>v!==null && typeof v==='object'&&!Array.isArray(v);
const ids=(v:unknown):string[]=>Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))]:[];
const validZone=(v:string):v is ZoneId=>Object.hasOwn(ZONE_BY_ID,v);
const stages=(v:unknown):Record<string,number[]>=>!dict(v)?{}:Object.fromEntries(Object.entries(v).filter(([k,a])=>k.startsWith('npc_')&&Array.isArray(a)).map(([k,a])=>[k,a.filter((n:number)=>[0,1,2].includes(n))]));
export function hasProgressSave(){return !!loadProgressSave()}
export function loadProgressSave(): Partial<ProgressSaveData> | null {
  for(const key of [PROGRESS_KEY,LEGACY_PROGRESS_KEY]){
    try{
      const raw=localStorage.getItem(key);
      if(!raw)continue;
      const p=JSON.parse(raw);
      if(!dict(p)||(!Number.isFinite(p.currentAct)&&!validZone(p.currentZone)&&!Array.isArray(p.inventoryIds)))continue;
      const out:Partial<ProgressSaveData>={version:SAVE_VERSION, currentAct:1,currentZone:'zone_9_archway'};
      for(const [key,max] of Object.entries({currentAct:5,bloodSeals:3,templeStage:2,hp:999,yang:999,sanity:100,savedAt:8640000000000000,coins:9999999,hellNotes:9999999})){
        if(Number.isFinite(p[key]))Object.assign(out,{[key]:Math.max(['hp','currentAct'].includes(key)?1:0,Math.min(max,Math.floor(p[key])))});
      }
      if(validZone(p.currentZone))out.currentZone=p.currentZone;
      if(['sunny','rain','ash'].includes(p.weather))out.weather=p.weather;
      for(const key of ['bossDefeated','templeCenserLit','schoolIronGateUnlocked'])if(typeof p[key]==='boolean')Object.assign(out,{[key]:p[key]});
      for(const key of ['inventoryIds','solvedPuzzles','collectedWarmthIds','claimedChoiceKeys'])if(Array.isArray(p[key]))Object.assign(out,{[key]:ids(p[key])});
      if(Array.isArray(p.ownedEquipmentIds))out.ownedEquipmentIds=ids(p.ownedEquipmentIds).filter(k=>Object.hasOwn(EQUIPMENT_CATALOG,k));
      if(Array.isArray(p.discoveredZones))out.discoveredZones=ids(p.discoveredZones).filter(validZone);
      out.seenNpcStages=stages(p.seenNpcStages);
      if(dict(p.consumables))out.consumables=Object.fromEntries(Object.entries(p.consumables).filter(([k,v])=>Object.hasOwn(CONSUMABLE_CATALOG,k)&&Number.isSafeInteger(v)&&v>=0));
      if(Array.isArray(p.quickConsumableSlots))out.quickConsumableSlots=Array.from({length:4},(_,i)=>{const k=p.quickConsumableSlots[i];return typeof k==='string'&&Object.hasOwn(CONSUMABLE_CATALOG,k)?k:null});
      if(dict(p.equipped)){
        const gear={...INITIAL_EQUIPPED};
        for(const slot of Object.keys(gear) as (keyof EquippedMap)[]){
          const k=p.equipped[slot];
          if(k===null||(typeof k==='string'&&EQUIPMENT_CATALOG[k]?.slot===slot))gear[slot]=k;
        }
        out.equipped=gear;
      }
      return out;
    }catch{continue}
  }
  return null;
}

export function saveProgressSave(data: Omit<ProgressSaveData, 'version' | 'savedAt'>): ProgressSaveData | null {
  try {
    const payload: ProgressSaveData = {
      ...data,
      version: SAVE_VERSION,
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
      masterVolume:Number.isFinite(parsed.masterVolume)?Math.min(1,Math.max(0,parsed.masterVolume!)):.72, isMuted:parsed.isMuted===true, totalClears:Number.isSafeInteger(parsed.totalClears)?parsed.totalClears!:0,
      discoveredZones: Array.isArray(parsed.discoveredZones)
        ? ids(parsed.discoveredZones).filter(validZone)
        : DEFAULT_GLOBAL_META.discoveredZones,
      collectedWarmthIds: Array.isArray(parsed.collectedWarmthIds)
        ? ids(parsed.collectedWarmthIds)
        : [],
      seenNpcStages: stages(parsed.seenNpcStages),
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings.filter(k=>typeof k==="string"&&Object.hasOwn(ENDING_CATALOG,k)) : [],
      endingTimestamps: dict(parsed.endingTimestamps)?Object.fromEntries(Object.entries(parsed.endingTimestamps).filter(([,v])=>Number.isFinite(v))):{},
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
