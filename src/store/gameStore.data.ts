import { ZoneId, WORLD_ZONES } from '../data/worldMap';
import { PaperBridePuzzleId, repairQuestItems } from '../data/questsAndGates';
import { NpcFormStage } from '../data/assetRegistry';
import {
  EQUIPMENT_CATALOG, EquipSlotId, EquippedMap, INITIAL_EQUIPPED, INITIAL_OWNED_EQUIPMENT, computeCharacterStats,
} from '../data/itemsAndEquipment';
import {
  EndingId, GlobalMetaData, loadGlobalMeta, loadProgressSave, mergeRunIntoGlobalMeta, saveProgressSave,
} from './saveManager';

export type WeatherMode = 'sunny' | 'rain' | 'ash';
export type EncyclopediaTab = 'scenes' | 'characters' | 'warmth' | 'endings';
export type AppScreen = 'title' | 'prologue' | 'playing' | 'ending';
export type BossPhase = 0 | 1 | 2 | 3 | 4;

export type ActiveOverlay =
  | null
  | { type: 'map' } | { type: 'codex'; initialTab?: EncyclopediaTab } | { type: 'inventory' }
  | { type: 'equipment' } | { type: 'prologue' } | { type: 'systemMenu' }
  | { type: 'warmth'; memoryId: string }
  | { type: 'npcDialogue'; npcId: string; stage: NpcFormStage }
  | { type: 'paperBride'; puzzleId: PaperBridePuzzleId; hotspotId: string };

export interface DialogueState {
  speaker: string; text: string; secondaryNote?: string; isCatWarning?: boolean; isSpiritTruth?: boolean;
}
export interface BloodSealCeremonyState {
  sealNumber: number; title: string; subtitle: string; consequence: string;
}

export interface GameState {
  appScreen: AppScreen; activeEnding: EndingId | null; globalMeta: GlobalMetaData; lastSavedAt: number | null;
  currentAct: number; bloodSeals: number; templeStage: number; isSpiritVision: boolean; weather: WeatherMode;
  hp: number; maxHp: number; yang: number; maxYang: number; sanity: number; maxSanity: number;
  inventoryIds: string[]; consumables: Record<string, number>; quickConsumableSlots: (string | null)[];
  coins: number; hellNotes: number; ownedEquipmentIds: string[]; equipped: EquippedMap; lampBoostUntil: number;
  seenNpcStages: Record<string, number[]>; claimedChoiceKeys: string[]; selectedSlot: number;
  collectedWarmthIds: string[]; discoveredZones: ZoneId[]; currentZone: ZoneId;
  pendingSpawn: { x: number; z: number } | null;
  schoolIronGateUnlocked: boolean; templeCenserLit: boolean; solvedPuzzles: string[];
  bossPhase: BossPhase; bossDefeated: boolean;
  activeOverlay: ActiveOverlay; dialogue: DialogueState | null; ceremony: BloodSealCeremonyState | null;
  toast: string | null; masterVolume: number; isMuted: boolean; debugPanelOpen: boolean;
  devModeUnlocked: boolean; godMode: boolean; infiniteYang: boolean; showColliders: boolean;
}

export type GameAction =
  | { type: 'START_NEW_GAME' } | { type: 'FINISH_PROLOGUE' } | { type: 'CONTINUE_SAVED_GAME' }
  | { type: 'RETURN_TO_TITLE' } | { type: 'MANUAL_SAVE' } | { type: 'MANUAL_LOAD' }
  | { type: 'SET_MASTER_VOLUME'; volume: number }
  | { type: 'TOGGLE_SPIRIT_VISION'; force?: boolean }
  | { type: 'TOGGLE_WEATHER' } | { type: 'SET_WEATHER'; weather: WeatherMode }
  | { type: 'TELEPORT_ZONE'; zoneId: ZoneId; spawn?: { x: number; z: number } }
  | { type: 'ENTER_SEAMLESS_ZONE'; zoneId: ZoneId }
  | { type: 'CLEAR_PENDING_SPAWN' } | { type: 'SET_OVERLAY'; overlay: ActiveOverlay }
  | { type: 'SHOW_DIALOGUE'; dialogue: DialogueState | null } | { type: 'SHOW_CEREMONY'; ceremony: BloodSealCeremonyState | null }
  | { type: 'COLLECT_WARMTH'; memoryId: string }
  | { type: 'ADD_ITEMS'; itemIds: string[]; toast?: string }
  | { type: 'ADD_CONSUMABLE'; consumableId: string; count?: number; toast?: string }
  | { type: 'USE_CONSUMABLE'; consumableId: string }
  | { type: 'ASSIGN_QUICK_SLOT'; slotIndex: number; consumableId: string | null }
  | { type: 'ADD_EQUIPMENT'; equipId: string; toast?: string }
  | { type: 'EQUIP_ITEM'; slot: EquipSlotId; equipId: string | null }
  | { type: 'RECORD_NPC_STAGE'; npcId: string; stage: NpcFormStage }
  | { type: 'CLAIM_CHOICE'; choiceKey: string }
  | { type: 'UNLOCK_SCHOOL_IRON_GATE' } | { type: 'LIGHT_TEMPLE_CENSER' }
  | { type: 'COMPLETE_PUZZLE'; puzzleId: string; advanceActTo?: number; setBloodSeals?: number; setTempleStage?: number; setWeather?: WeatherMode; ceremony?: BloodSealCeremonyState }
  | { type: 'SET_BOSS_PHASE'; phase: BossPhase } | { type: 'COMPLETE_BOSS_SEAL3' }
  | { type: 'TRIGGER_ENDING'; endingId: EndingId } | { type: 'SELECT_SLOT'; index: number }
  | { type: 'ADJUST_HP'; delta: number; allowZero?: boolean }
  | { type: 'ADJUST_YANG'; delta: number } | { type: 'ADJUST_SANITY'; delta: number }
  | { type: 'ADJUST_COINS'; delta: number; toast?: string } | { type: 'ADJUST_HELL_NOTES'; delta: number; toast?: string }
  | { type: 'SET_TOAST'; message: string | null } | { type: 'TOGGLE_MUTE' } | { type: 'TOGGLE_DEBUG_PANEL' }
  | { type: 'DEBUG_JUMP_ACT'; act: number } | { type: 'DEBUG_JUMP_PROLOGUE' }
  | { type: 'DEBUG_SET_SEALS'; seals: number } | { type: 'DEBUG_SET_TEMPLE_STAGE'; stage: number }
  | { type: 'DEBUG_REFILL_VITALS' } | { type: 'DEBUG_GRANT_ALL_ITEMS' } | { type: 'DEBUG_CLEAR_INVENTORY' }
  | { type: 'DEBUG_UNLOCK_ALL_CODEX' } | { type: 'DEBUG_CLEAR_WARMTH' }
  | { type: 'DEBUG_TOGGLE_GOD_MODE' } | { type: 'DEBUG_TOGGLE_INFINITE_YANG' } | { type: 'DEBUG_TOGGLE_COLLIDERS' }
  | { type: 'DEBUG_ENTER_MAHAVIRA_HALL' } | { type: 'RESET_SAVE' };

const INITIAL_STATS = computeCharacterStats(INITIAL_EQUIPPED);
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export const uniqPush = <T,>(arr: T[], item: T) => (arr.includes(item) ? arr : [...arr, item]);

export function createFreshRunState(globalMeta: GlobalMetaData, appScreen: AppScreen): GameState {
  return {
    appScreen, activeEnding: null, globalMeta, lastSavedAt: null,
    currentAct: 1, bloodSeals: 0, templeStage: 0, isSpiritVision: false, weather: 'rain',
    hp: INITIAL_STATS.maxHp, maxHp: INITIAL_STATS.maxHp, yang: INITIAL_STATS.maxYang, maxYang: INITIAL_STATS.maxYang,
    sanity: 92, maxSanity: 100,
    inventoryIds: ['item_oil_lamp'],
    consumables: {
      cons_cinnabar_talisman: 3, cons_hemostatic: 2, cons_incense_stub: 1, cons_coarse_tea: 2,
      cons_fire_striker: 2, cons_paper_candle: 1, cons_realgar_wine: 1, cons_lamp_oil: 2,
    },
    quickConsumableSlots: ['cons_coarse_tea', 'cons_hemostatic', 'cons_lamp_oil', 'cons_realgar_wine'],
    coins: 128, hellNotes: 9,
    ownedEquipmentIds: [...INITIAL_OWNED_EQUIPMENT], equipped: { ...INITIAL_EQUIPPED }, lampBoostUntil: 0,
    seenNpcStages: {}, claimedChoiceKeys: [], selectedSlot: 0, collectedWarmthIds: [],
    discoveredZones: WORLD_ZONES.filter((z) => z.discoveredByDefault).map((z) => z.id),
    currentZone: 'zone_9_archway', pendingSpawn: null,
    schoolIronGateUnlocked: false, templeCenserLit: false, solvedPuzzles: [],
    bossPhase: 0, bossDefeated: false, activeOverlay: null, dialogue: null, ceremony: null, toast: null,
    masterVolume: globalMeta.masterVolume, isMuted: globalMeta.isMuted, debugPanelOpen: false,
    devModeUnlocked: false, godMode: false, infiniteYang: false, showColliders: false,
  };
}

export const INITIAL_GAME_STATE: GameState = createFreshRunState(loadGlobalMeta(), 'title');

export function hydrateFromProgressSave(globalMeta: GlobalMetaData, appScreen: AppScreen): GameState {
  const base = createFreshRunState(globalMeta, appScreen);
  const parsed = loadProgressSave();
  if (!parsed) return base;

  const owned = Array.from(new Set(parsed.ownedEquipmentIds ?? INITIAL_OWNED_EQUIPMENT))
    .filter((id) => Object.hasOwn(EQUIPMENT_CATALOG, id));
  const ownedSet = new Set(owned);
  const rawEq: EquippedMap = { ...INITIAL_EQUIPPED, ...(parsed.equipped ?? {}) };
  const equipped: EquippedMap = { ...INITIAL_EQUIPPED };
  for (const slot of Object.keys(equipped) as EquipSlotId[]) {
    const id = rawEq[slot];
    equipped[slot] = id && ownedSet.has(id) && EQUIPMENT_CATALOG[id]?.slot === slot ? id : null;
  }
  const stats = computeCharacterStats(equipped);

  return {
    ...base, ...parsed,
    inventoryIds: repairQuestItems(parsed.inventoryIds ?? [], parsed.solvedPuzzles ?? []),
    ownedEquipmentIds: owned, equipped, appScreen, activeEnding: null, globalMeta,
    lastSavedAt: parsed.savedAt ?? null,
    maxHp: stats.maxHp, maxYang: stats.maxYang,
    hp: clamp(parsed.hp ?? stats.maxHp, 0, stats.maxHp),
    yang: clamp(parsed.yang ?? stats.maxYang, 0, stats.maxYang),
    sanity: clamp(parsed.sanity ?? base.sanity, 0, base.maxSanity),
    bossPhase: 0, activeOverlay: null, dialogue: null, ceremony: null, toast: null,
    pendingSpawn: null, debugPanelOpen: false, lampBoostUntil: 0,
  };
}

export function persistRunSnapshot(s: GameState): number | null {
  return saveProgressSave({
    currentAct: s.currentAct, bloodSeals: s.bloodSeals, templeStage: s.templeStage, weather: s.weather,
    hp: Number.isFinite(s.hp) ? clamp(Math.round(s.hp), 0, s.maxHp) : s.maxHp,
    yang: Number.isFinite(s.yang) ? clamp(Math.round(s.yang), 0, s.maxYang) : s.maxYang,
    sanity: Number.isFinite(s.sanity) ? clamp(Math.round(s.sanity), 0, s.maxSanity) : s.maxSanity,
    inventoryIds: s.inventoryIds, consumables: s.consumables, quickConsumableSlots: s.quickConsumableSlots,
    coins: s.coins, hellNotes: s.hellNotes, ownedEquipmentIds: s.ownedEquipmentIds, equipped: s.equipped,
    seenNpcStages: s.seenNpcStages, claimedChoiceKeys: s.claimedChoiceKeys,
    collectedWarmthIds: s.collectedWarmthIds, discoveredZones: s.discoveredZones, currentZone: s.currentZone,
    schoolIronGateUnlocked: s.schoolIronGateUnlocked, templeCenserLit: s.templeCenserLit,
    solvedPuzzles: s.solvedPuzzles, bossDefeated: s.bossDefeated,
  })?.savedAt ?? null;
}

export const syncMeta = (s: Pick<GameState, 'discoveredZones' | 'collectedWarmthIds' | 'seenNpcStages'>) =>
  mergeRunIntoGlobalMeta({ discoveredZones: s.discoveredZones, collectedWarmthIds: s.collectedWarmthIds, seenNpcStages: s.seenNpcStages });
