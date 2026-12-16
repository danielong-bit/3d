import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { ZoneId, WORLD_ZONES } from '../data/worldMap';
import { PaperBridePuzzleId, repairQuestItems } from '../data/questsAndGates';
import { NpcFormStage } from '../data/assetRegistry';
import { WARMTH_MEMORIES } from '../data/warmthMemories';
import { CORE_NPCS } from '../data/npcs';
import {
  CONSUMABLE_CATALOG,
  EQUIPMENT_CATALOG,
  EQUIPMENT_LIST,
  EquipSlotId,
  EquippedMap,
  INITIAL_EQUIPPED,
  INITIAL_OWNED_EQUIPMENT,
  computeCharacterStats,
} from '../data/itemsAndEquipment';
import {
  EndingId,
  GlobalMetaData,
  clearProgressSave,
  loadGlobalMeta,
  loadProgressSave,
  mergeRunIntoGlobalMeta,
  recordUnlockedEnding,
  saveProgressSave,
  updateAudioPreferences,
} from './saveManager';

export type WeatherMode = 'sunny' | 'rain' | 'ash';
export type EncyclopediaTab = 'scenes' | 'characters' | 'warmth' | 'endings';
export type AppScreen = 'title' | 'prologue' | 'playing' | 'ending';
export type BossPhase = 0 | 1 | 2 | 3 | 4; // 0: idle, 1: flesh anchors, 2: paper effigies, 3: sutra debate, 4: purified

export type ActiveOverlay =
  | null
  | { type: 'map' }
  | { type: 'codex'; initialTab?: EncyclopediaTab }
  | { type: 'inventory' }
  | { type: 'equipment' }
  | { type: 'prologue' }
  | { type: 'systemMenu' }
  | { type: 'warmth'; memoryId: string }
  | { type: 'npcDialogue'; npcId: string; stage: NpcFormStage }
  | {
      type: 'paperBride';
      puzzleId: PaperBridePuzzleId;
      hotspotId: string;
    };

export interface DialogueState {
  speaker: string;
  text: string;
  secondaryNote?: string;
  isCatWarning?: boolean;
  isSpiritTruth?: boolean;
}

export interface BloodSealCeremonyState {
  sealNumber: number;
  title: string;
  subtitle: string;
  consequence: string;
}

export interface GameState {
  /** Top-level game flow screen */
  appScreen: AppScreen;
  /** Ending triggered in Act 5 */
  activeEnding: EndingId | null;
  /** Permanent cross-playthrough meta archive (endings, codex, warmth, audio prefs) */
  globalMeta: GlobalMetaData;
  /** Timestamp of latest save */
  lastSavedAt: number | null;

  currentAct: number; // 1..5
  bloodSeals: number; // 0..3
  templeStage: number; // 0: normal, 1: ash-covered, 2: blood-seeping & open
  isSpiritVision: boolean;
  weather: WeatherMode;
  hp: number;
  maxHp: number;
  yang: number;
  maxYang: number;
  sanity: number;
  maxSanity: number;
  /** Task & clue key items */
  inventoryIds: string[];
  /** Consumable quantities keyed by consumable ID */
  consumables: Record<string, number>;
  /** 4 quickbar consumable slots (keyboard 1-4) */
  quickConsumableSlots: (string | null)[];
  /** Currencies displayed in bottom inventory bar */
  coins: number;
  hellNotes: number;
  /** Equipment ownership & 7-slot paperdoll */
  ownedEquipmentIds: string[];
  equipped: EquippedMap;
  /** Temporary Lamp Oil boost expiration timestamp (Date.now()) */
  lampBoostUntil: number;
  /** Tracked seen forms per NPC ID for the Character Encyclopedia */
  seenNpcStages: Record<string, number[]>;
  /** Dialogue choice IDs already claimed so gifts don't duplicate infinitely */
  claimedChoiceKeys: string[];
  selectedSlot: number; // 0..4
  collectedWarmthIds: string[];
  discoveredZones: ZoneId[];
  currentZone: ZoneId;
  pendingSpawn: { x: number; z: number } | null;
  schoolIronGateUnlocked: boolean;
  templeCenserLit: boolean;
  solvedPuzzles: string[];
  /** Act 5 Mahavira Hall Boss state */
  bossPhase: BossPhase;
  bossDefeated: boolean;

  activeOverlay: ActiveOverlay;
  dialogue: DialogueState | null;
  ceremony: BloodSealCeremonyState | null;
  toast: string | null;
  masterVolume: number;
  isMuted: boolean;
  debugPanelOpen: boolean;
}

const INITIAL_STATS = computeCharacterStats(INITIAL_EQUIPPED);

function createFreshRunState(globalMeta: GlobalMetaData, appScreen: AppScreen): GameState {
  return {
    appScreen,
    activeEnding: null,
    globalMeta,
    lastSavedAt: null,
    currentAct: 1,
    bloodSeals: 0,
    templeStage: 0,
    isSpiritVision: false,
    weather: 'rain',
    hp: INITIAL_STATS.maxHp,
    maxHp: INITIAL_STATS.maxHp,
    yang: INITIAL_STATS.maxYang,
    maxYang: INITIAL_STATS.maxYang,
    sanity: 92,
    maxSanity: 100,
    inventoryIds: ['item_oil_lamp'],
    consumables: {
      cons_cinnabar_talisman: 3,
      cons_hemostatic: 2,
      cons_incense_stub: 1,
      cons_coarse_tea: 2,
      cons_fire_striker: 2,
      cons_paper_candle: 1,
      cons_realgar_wine: 1,
      cons_lamp_oil: 2,
    },
    quickConsumableSlots: ['cons_coarse_tea', 'cons_hemostatic', 'cons_lamp_oil', 'cons_realgar_wine'],
    coins: 128,
    hellNotes: 9,
    ownedEquipmentIds: INITIAL_OWNED_EQUIPMENT,
    equipped: INITIAL_EQUIPPED,
    lampBoostUntil: 0,
    seenNpcStages: {},
    claimedChoiceKeys: [],
    selectedSlot: 0,
    collectedWarmthIds: [],
    discoveredZones: WORLD_ZONES.filter((z) => z.discoveredByDefault).map((z) => z.id),
    currentZone: 'zone_9_archway',
    pendingSpawn: null,
    schoolIronGateUnlocked: false,
    templeCenserLit: false,
    solvedPuzzles: [],
    bossPhase: 0,
    bossDefeated: false,
    activeOverlay: null,
    dialogue: null,
    ceremony: null,
    toast: null,
    masterVolume: globalMeta.masterVolume,
    isMuted: globalMeta.isMuted,
    debugPanelOpen: false,
  };
}

export const INITIAL_GAME_STATE: GameState = createFreshRunState(loadGlobalMeta(), 'title');

function hydrateFromProgressSave(globalMeta: GlobalMetaData, appScreen: AppScreen): GameState {
  const base = createFreshRunState(globalMeta, appScreen);
  const parsed = loadProgressSave();
  if (!parsed) return base;

  const equipped: EquippedMap = {
    ...INITIAL_EQUIPPED,
    ...(parsed.equipped ?? {}),
  };
  const stats = computeCharacterStats(equipped);

  return {
    ...base,
    ...parsed,
    inventoryIds: repairQuestItems(parsed.inventoryIds ?? [], parsed.solvedPuzzles ?? []),
    appScreen,
    activeEnding: null,
    globalMeta,
    lastSavedAt: parsed.savedAt ?? null,
    equipped,
    maxHp: stats.maxHp,
    maxYang: stats.maxYang,
    hp: Math.min(parsed.hp ?? stats.maxHp, stats.maxHp),
    yang: Math.min(parsed.yang ?? stats.maxYang, stats.maxYang),
    bossPhase: 0,
    activeOverlay: null,
    dialogue: null,
    ceremony: null,
    toast: null,
    pendingSpawn: null,
    debugPanelOpen: false,
    lampBoostUntil: 0,
  };
}

type GameAction =
  | { type: 'START_NEW_GAME' }
  | { type: 'FINISH_PROLOGUE' }
  | { type: 'CONTINUE_SAVED_GAME' }
  | { type: 'RETURN_TO_TITLE' }
  | { type: 'MANUAL_SAVE' }
  | { type: 'MANUAL_LOAD' }
  | { type: 'SET_MASTER_VOLUME'; volume: number }
  | { type: 'TOGGLE_SPIRIT_VISION'; force?: boolean }
  | { type: 'TOGGLE_WEATHER' }
  | { type: 'SET_WEATHER'; weather: WeatherMode }
  | { type: 'TELEPORT_ZONE'; zoneId: ZoneId; spawn?: { x: number; z: number } }
  | { type: 'CLEAR_PENDING_SPAWN' }
  | { type: 'SET_OVERLAY'; overlay: ActiveOverlay }
  | { type: 'SHOW_DIALOGUE'; dialogue: DialogueState | null }
  | { type: 'SHOW_CEREMONY'; ceremony: BloodSealCeremonyState | null }
  | { type: 'COLLECT_WARMTH'; memoryId: string }
  | { type: 'ADD_ITEMS'; itemIds: string[]; toast?: string }
  | { type: 'ADD_CONSUMABLE'; consumableId: string; count?: number; toast?: string }
  | { type: 'USE_CONSUMABLE'; consumableId: string }
  | { type: 'ASSIGN_QUICK_SLOT'; slotIndex: number; consumableId: string | null }
  | { type: 'ADD_EQUIPMENT'; equipId: string; toast?: string }
  | { type: 'EQUIP_ITEM'; slot: EquipSlotId; equipId: string | null }
  | { type: 'RECORD_NPC_STAGE'; npcId: string; stage: NpcFormStage }
  | { type: 'CLAIM_CHOICE'; choiceKey: string }
  | { type: 'UNLOCK_SCHOOL_IRON_GATE' }
  | { type: 'LIGHT_TEMPLE_CENSER' }
  | {
      type: 'COMPLETE_PUZZLE';
      puzzleId: string;
      advanceActTo?: number;
      setBloodSeals?: number;
      setTempleStage?: number;
      setWeather?: WeatherMode;
      ceremony?: BloodSealCeremonyState;
    }
  | { type: 'SET_BOSS_PHASE'; phase: BossPhase }
  | { type: 'COMPLETE_BOSS_SEAL3' }
  | { type: 'TRIGGER_ENDING'; endingId: EndingId }
  | { type: 'SELECT_SLOT'; index: number }
  | { type: 'ADJUST_HP'; delta: number; allowZero?: boolean }
  | { type: 'ADJUST_YANG'; delta: number }
  | { type: 'ADJUST_SANITY'; delta: number }
  | { type: 'SET_TOAST'; message: string | null }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'TOGGLE_DEBUG_PANEL' }
  | { type: 'DEBUG_JUMP_ACT'; act: number }
  | { type: 'DEBUG_REFILL_VITALS' }
  | { type: 'DEBUG_GRANT_ALL_ITEMS' }
  | { type: 'DEBUG_UNLOCK_ALL_CODEX' }
  | { type: 'DEBUG_ENTER_MAHAVIRA_HALL' }
  | { type: 'RESET_SAVE' };

function persistRunSnapshot(state: GameState): number | null {
  const saved = saveProgressSave({
    currentAct: state.currentAct,
    bloodSeals: state.bloodSeals,
    templeStage: state.templeStage,
    weather: state.weather,
    hp: Math.round(state.hp || state.maxHp),
    yang: Math.round(state.yang),
    sanity: Math.round(state.sanity),
    inventoryIds: state.inventoryIds,
    consumables: state.consumables,
    quickConsumableSlots: state.quickConsumableSlots,
    coins: state.coins,
    hellNotes: state.hellNotes,
    ownedEquipmentIds: state.ownedEquipmentIds,
    equipped: state.equipped,
    seenNpcStages: state.seenNpcStages,
    claimedChoiceKeys: state.claimedChoiceKeys,
    collectedWarmthIds: state.collectedWarmthIds,
    discoveredZones: state.discoveredZones,
    currentZone: state.currentZone,
    schoolIronGateUnlocked: state.schoolIronGateUnlocked,
    templeCenserLit: state.templeCenserLit,
    solvedPuzzles: state.solvedPuzzles,
    bossDefeated: state.bossDefeated,
  });
  return saved?.savedAt ?? null;
}

function loadInitialState(): GameState {
  const meta = loadGlobalMeta();
  return hydrateFromProgressSave(meta, 'title');
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'START_NEW_GAME': {
      clearProgressSave();
      const meta = loadGlobalMeta();
      const fresh = createFreshRunState(meta, 'prologue');
      return {
        ...fresh,
        weather: 'rain',
        currentZone: 'zone_9_archway',
      };
    }
    case 'FINISH_PROLOGUE': {
      const next: GameState = {
        ...state,
        appScreen: 'playing',
        currentZone: 'zone_9_archway',
        weather: 'rain',
        isSpiritVision: false,
        pendingSpawn: { x: -2.0, z: 1.5 },
        toast: '已抵达 ⑨ 入镇牌坊：沿右侧青石道步行可进入 ① 主要大街，按 [Q] 可切换灵视。',
      };
      const savedAt = persistRunSnapshot(next);
      return { ...next, lastSavedAt: savedAt };
    }
    case 'CONTINUE_SAVED_GAME': {
      const meta = loadGlobalMeta();
      const loaded = hydrateFromProgressSave(meta, 'playing');
      return {
        ...loaded,
        toast: `已续写旧梦：第 ${loaded.currentAct} 幕 · 血封 ${loaded.bloodSeals}/3`,
      };
    }
    case 'RETURN_TO_TITLE': {
      const nextMeta = mergeRunIntoGlobalMeta({
        discoveredZones: state.discoveredZones,
        collectedWarmthIds: state.collectedWarmthIds,
        seenNpcStages: state.seenNpcStages,
      });
      return {
        ...state,
        appScreen: 'title',
        activeEnding: null,
        activeOverlay: null,
        dialogue: null,
        ceremony: null,
        debugPanelOpen: false,
        bossPhase: 0,
        globalMeta: nextMeta,
      };
    }
    case 'MANUAL_SAVE': {
      const savedAt = persistRunSnapshot(state);
      const nextMeta = mergeRunIntoGlobalMeta({
        discoveredZones: state.discoveredZones,
        collectedWarmthIds: state.collectedWarmthIds,
        seenNpcStages: state.seenNpcStages,
      });
      return {
        ...state,
        lastSavedAt: savedAt,
        globalMeta: nextMeta,
        toast: savedAt?'进度已保存。':'存档失败，请检查本地存储空间和权限。',
      };
    }
    case 'MANUAL_LOAD': {
      const meta = loadGlobalMeta();
      const loaded = hydrateFromProgressSave(meta, 'playing');
      return {
        ...loaded,
        toast: '已读取最近一次本地存档。',
      };
    }
    case 'SET_MASTER_VOLUME': {
      const vol = Math.max(0, Math.min(1, action.volume));
      const nextMeta = updateAudioPreferences(vol, state.isMuted);
      return {
        ...state,
        masterVolume: vol,
        globalMeta: nextMeta,
      };
    }
    case 'TOGGLE_SPIRIT_VISION': {
      const next = action.force !== undefined ? action.force : !state.isSpiritVision;
      if (next && state.yang <= 4) {
        return {
          ...state,
          isSpiritVision: false,
          toast: '阳火微弱，暂无法开启黑猫灵视。可饮用粗茶/雄黄酒或稍候回温。',
        };
      }
      return {
        ...state,
        isSpiritVision: next,
        toast: next
          ? '黑猫灵视已开：红白民俗真相与三态畸变显形，阳火正在缓降'
          : '已归返表世界：灵佛古镇重现繁华假象',
      };
    }
    case 'TOGGLE_WEATHER': {
      const order: WeatherMode[] = ['sunny', 'rain', 'ash'];
      const nextIdx = (order.indexOf(state.weather) + 1) % order.length;
      const nextWeather = order[nextIdx];
      const msg =
        nextWeather === 'rain'
          ? '天色转阴：江南细雨纷纷，青石泛起微弱灯影'
          : nextWeather === 'ash'
            ? '异象降临：全镇飘落阴冷黑灰，香火灰烬遮天'
            : '云开日出：日照硬朗，古镇飞檐投下明晰长影';
      return {
        ...state,
        weather: nextWeather,
        toast: msg,
      };
    }
    case 'SET_WEATHER':
      return { ...state, weather: action.weather };
    case 'TELEPORT_ZONE': {
      const discovered = state.discoveredZones.includes(action.zoneId)
        ? state.discoveredZones
        : [...state.discoveredZones, action.zoneId];
      return {
        ...state,
        currentZone: action.zoneId,
        pendingSpawn: action.spawn ?? null,
        discoveredZones: discovered,
        bossPhase: action.zoneId === 'zone_2_mahavira_hall' ? state.bossPhase : 0,
        activeOverlay: null,
        dialogue: null,
      };
    }
    case 'CLEAR_PENDING_SPAWN':
      return { ...state, pendingSpawn: null };
    case 'SET_OVERLAY':
      return {
        ...state,
        activeOverlay: action.overlay,
        dialogue: action.overlay ? null : state.dialogue,
      };
    case 'SHOW_DIALOGUE':
      return { ...state, dialogue: action.dialogue };
    case 'SHOW_CEREMONY':
      return { ...state, ceremony: action.ceremony };
    case 'COLLECT_WARMTH': {
      const already = state.collectedWarmthIds.includes(action.memoryId);
      const nextCollected = already
        ? state.collectedWarmthIds
        : [...state.collectedWarmthIds, action.memoryId];
      const nextMeta = mergeRunIntoGlobalMeta({
        discoveredZones: state.discoveredZones,
        collectedWarmthIds: nextCollected,
        seenNpcStages: state.seenNpcStages,
      });
      return {
        ...state,
        collectedWarmthIds: nextCollected,
        globalMeta: nextMeta,
        activeOverlay: { type: 'warmth', memoryId: action.memoryId },
        dialogue: null,
        toast: already
          ? state.toast
          : nextCollected.length === 6
            ? '已集齐 6 则人间烟火！真结局破执筹码已成。'
            : `已收录至《灵佛烟火志》（${nextCollected.length}/10）`,
      };
    }
    case 'ADD_ITEMS': {
      const merged = [...state.inventoryIds];
      action.itemIds.forEach((id) => {
        if (!merged.includes(id)) merged.push(id);
      });
      return {
        ...state,
        inventoryIds: merged,
        toast: action.toast ?? state.toast,
      };
    }
    case 'ADD_CONSUMABLE': {
      const count = action.count ?? 1;
      const cur = state.consumables[action.consumableId] ?? 0;
      const item = CONSUMABLE_CATALOG[action.consumableId];
      return {
        ...state,
        consumables: {
          ...state.consumables,
          [action.consumableId]: cur + count,
        },
        toast: action.toast ?? (item ? `获得消耗品【${item.name}】×${count}` : state.toast),
      };
    }
    case 'USE_CONSUMABLE': {
      const item = CONSUMABLE_CATALOG[action.consumableId];
      const curCount = state.consumables[action.consumableId] ?? 0;
      if (!item || !item.usable || curCount <= 0) {
        return { ...state, toast: '该消耗品库存不足。' };
      }

      const nextHp = Math.min(state.maxHp, state.hp + (item.hpRestore ?? 0));
      const nextYang = Math.min(state.maxYang, state.yang + (item.yangRestore ?? 0));
      const nextSanity = Math.min(state.maxSanity, state.sanity + (item.sanityRestore ?? 0));
      const nextBoost = item.lampBoostSeconds
        ? Date.now() + item.lampBoostSeconds * 1000
        : state.lampBoostUntil;

      const effects: string[] = [];
      if (item.hpRestore) effects.push(`命火+${item.hpRestore}`);
      if (item.yangRestore) effects.push(`阳火+${item.yangRestore}`);
      if (item.sanityRestore) effects.push(`心智+${item.sanityRestore}`);
      if (item.lampBoostSeconds) effects.push(`油灯照明大增(${item.lampBoostSeconds}s)`);

      return {
        ...state,
        hp: nextHp,
        yang: nextYang,
        sanity: nextSanity,
        lampBoostUntil: nextBoost,
        consumables: {
          ...state.consumables,
          [action.consumableId]: curCount - 1,
        },
        toast: `已使用【${item.name}】：${effects.join(' · ')}`,
      };
    }
    case 'ASSIGN_QUICK_SLOT': {
      const idx = Math.max(0, Math.min(3, action.slotIndex));
      const nextSlots = [...state.quickConsumableSlots];
      nextSlots[idx] = action.consumableId;
      const item = action.consumableId ? CONSUMABLE_CATALOG[action.consumableId] : null;
      return {
        ...state,
        quickConsumableSlots: nextSlots,
        toast: item ? `已将【${item.name}】装入快捷栏 [${idx + 1}]` : `已清空快捷栏 [${idx + 1}]`,
      };
    }
    case 'ADD_EQUIPMENT': {
      const already = state.ownedEquipmentIds.includes(action.equipId);
      const equip = EQUIPMENT_CATALOG[action.equipId];
      return {
        ...state,
        ownedEquipmentIds: already ? state.ownedEquipmentIds : [...state.ownedEquipmentIds, action.equipId],
        toast: action.toast ?? (equip ? `获得装备【${equip.name}】，按 [C] 可穿戴！` : state.toast),
      };
    }
    case 'EQUIP_ITEM': {
      const nextEquipped: EquippedMap = {
        ...state.equipped,
        [action.slot]: action.equipId,
      };
      const stats = computeCharacterStats(nextEquipped);
      const eq = action.equipId ? EQUIPMENT_CATALOG[action.equipId] : null;
      return {
        ...state,
        equipped: nextEquipped,
        maxHp: stats.maxHp,
        maxYang: stats.maxYang,
        hp: Math.min(state.hp + Math.max(0, stats.maxHp - state.maxHp), stats.maxHp),
        yang: Math.min(state.yang + Math.max(0, stats.maxYang - state.maxYang), stats.maxYang),
        toast: eq ? `已装备【${eq.name}】` : '已卸下该部位装备',
      };
    }
    case 'RECORD_NPC_STAGE': {
      if (action.npcId === 'npc_jiang_boatman' && state.currentAct >= 2 && !state.claimedChoiceKeys.includes('pier_spoke_after_act2')) {
        state = { ...state, claimedChoiceKeys: [...state.claimedChoiceKeys, 'pier_spoke_after_act2'] };
      }
      const prevStages = state.seenNpcStages[action.npcId] ?? [];
      if (prevStages.includes(action.stage)) return state;
      const nextSeen = {
        ...state.seenNpcStages,
        [action.npcId]: [...prevStages, action.stage].sort(),
      };
      const nextMeta = mergeRunIntoGlobalMeta({
        discoveredZones: state.discoveredZones,
        collectedWarmthIds: state.collectedWarmthIds,
        seenNpcStages: nextSeen,
      });
      return {
        ...state,
        seenNpcStages: nextSeen,
        globalMeta: nextMeta,
      };
    }
    case 'CLAIM_CHOICE': {
      if (state.claimedChoiceKeys.includes(action.choiceKey)) return state;
      return {
        ...state,
        claimedChoiceKeys: [...state.claimedChoiceKeys, action.choiceKey],
      };
    }
    case 'UNLOCK_SCHOOL_IRON_GATE': {
      const discovered = state.discoveredZones.includes('zone_4_mystery_house')
        ? state.discoveredZones
        : [...state.discoveredZones, 'zone_4_mystery_house' as ZoneId];
      return {
        ...state,
        schoolIronGateUnlocked: true,
        discoveredZones: discovered,
        toast: '铁链应声而断！④ 神秘老宅已在《灵佛镇舆图》中永久显现。',
      };
    }
    case 'LIGHT_TEMPLE_CENSER':
      return {
        ...state,
        templeCenserLit: true,
        toast: '残香已燃！古篆“敕·镇·冥”显现，后院渗雾古井现已可入内破封。',
      };
    case 'COMPLETE_PUZZLE': {
      const solved = state.solvedPuzzles.includes(action.puzzleId)
        ? state.solvedPuzzles
        : [...state.solvedPuzzles, action.puzzleId];
      return {
        ...state,
        solvedPuzzles: solved,
        currentAct: action.advanceActTo
          ? Math.max(state.currentAct, action.advanceActTo)
          : state.currentAct,
        bloodSeals:
          action.setBloodSeals !== undefined
            ? Math.max(state.bloodSeals, action.setBloodSeals)
            : state.bloodSeals,
        templeStage:
          action.setTempleStage !== undefined
            ? Math.max(state.templeStage, action.setTempleStage)
            : state.templeStage,
        weather: action.setWeather ?? state.weather,
        ceremony: action.ceremony ?? state.ceremony,
      };
    }
    case 'SET_BOSS_PHASE':
      return {
        ...state,
        bossPhase: action.phase,
      };
    case 'COMPLETE_BOSS_SEAL3':
      return {
        ...state,
        bloodSeals: 3,
        bossPhase: 4,
        bossDefeated: true,
        isSpiritVision: false,
      };
    case 'TRIGGER_ENDING': {
      const merged = mergeRunIntoGlobalMeta({
        discoveredZones: state.discoveredZones,
        collectedWarmthIds: state.collectedWarmthIds,
        seenNpcStages: state.seenNpcStages,
      });
      const nextMeta = recordUnlockedEnding(action.endingId);
      return {
        ...state,
        appScreen: 'ending',
        activeEnding: action.endingId,
        activeOverlay: null,
        dialogue: null,
        ceremony: null,
        debugPanelOpen: false,
        globalMeta: {
          ...merged,
          ...nextMeta,
        },
      };
    }
    case 'SELECT_SLOT':
      return { ...state, selectedSlot: Math.max(0, Math.min(4, action.index)) };
    case 'ADJUST_HP':
      return {
        ...state,
        hp: Math.max(action.allowZero ? 0 : 1, Math.min(state.maxHp, state.hp + action.delta)),
      };
    case 'ADJUST_YANG': {
      const nextYang = Math.max(0, Math.min(state.maxYang, state.yang + action.delta));
      if (nextYang <= 0 && state.isSpiritVision) {
        return {
          ...state,
          yang: 0,
          isSpiritVision: false,
          toast: '阳火耗尽！黑猫急鸣一声，将你拉回表世界。',
        };
      }
      return { ...state, yang: nextYang };
    }
    case 'ADJUST_SANITY': {
      const nextSanity = Math.max(0, Math.min(state.maxSanity, state.sanity + action.delta));
      return { ...state, sanity: nextSanity };
    }
    case 'SET_TOAST':
      return { ...state, toast: action.message };
    case 'TOGGLE_MUTE': {
      const nextMuted = !state.isMuted;
      const nextMeta = updateAudioPreferences(state.masterVolume, nextMuted);
      return { ...state, isMuted: nextMuted, globalMeta: nextMeta };
    }
    case 'TOGGLE_DEBUG_PANEL':
      return { ...state, debugPanelOpen: !state.debugPanelOpen };
    case 'DEBUG_JUMP_ACT': {
      const act = Math.max(1, Math.min(5, action.act));
      const items = new Set(state.inventoryIds);
      items.add('item_oil_lamp');
      let ironUnlocked = state.schoolIronGateUnlocked;
      let seals = state.bloodSeals;
      let tStage = state.templeStage;
      let weather = state.weather;
      const discovered = new Set(state.discoveredZones);

      if (act >= 2) {
        items.add('item_wish_ledger_page');
      }
      if (act >= 3) {
        items.add('item_cracked_tablet');
        items.add('item_rusty_iron_key');
        items.add('item_cinnabar_talisman');
      }
      if (act >= 4) {
        ironUnlocked = true;
        discovered.add('zone_4_mystery_house');
        items.add('item_annotated_sutra');
        items.add('item_zhijing_notes');
        items.add('item_temple_seal_map');
        items.add('item_incense_stub');
        seals = Math.max(seals, 1);
        tStage = Math.max(tStage, 1);
        weather = 'ash';
      }
      if (act >= 5) {
        items.add('item_soul_bell');
        items.add('item_zhenxin_key');
        seals = Math.max(seals, 2);
        tStage = 2;
      }

      return {
        ...state,
        currentAct: act,
        inventoryIds: Array.from(items),
        schoolIronGateUnlocked: ironUnlocked,
        discoveredZones: Array.from(discovered),
        bloodSeals: seals,
        templeStage: tStage,
        weather,
        toast: `[调试] 已跳转至第 ${act} 幕并同步对应前置信物`,
      };
    }
    case 'DEBUG_REFILL_VITALS':
      return {
        ...state,
        hp: state.maxHp,
        yang: state.maxYang,
        sanity: state.maxSanity,
        toast: '[调试] 命火 / 阳火 / 心智已补满',
      };
    case 'DEBUG_GRANT_ALL_ITEMS': {
      const allIds = [
        'item_oil_lamp',
        'item_wish_ledger_page',
        'item_cracked_tablet',
        'item_rusty_iron_key',
        'item_cinnabar_talisman',
        'item_annotated_sutra',
        'item_zhijing_notes',
        'item_temple_seal_map',
        'item_incense_stub',
        'item_soul_bell',
        'item_zhenxin_key',
      ];
      const discovered = WORLD_ZONES.map((z) => z.id);
      const allEquip = EQUIPMENT_LIST.map((e) => e.id);
      const stockedCons: Record<string, number> = { ...state.consumables };
      Object.keys(CONSUMABLE_CATALOG).forEach((id) => {
        stockedCons[id] = Math.max(stockedCons[id] ?? 0, 5);
      });
      return {
        ...state,
        inventoryIds: allIds,
        ownedEquipmentIds: allEquip,
        consumables: stockedCons,
        schoolIronGateUnlocked: true,
        discoveredZones: discovered,
        toast: '[调试] 已发放全套主线信物、全部 7 部位装备、消耗品与九区传送',
      };
    }
    case 'DEBUG_UNLOCK_ALL_CODEX': {
      const allWarmth = WARMTH_MEMORIES.map((w) => w.id);
      const allNpcStages: Record<string, number[]> = {};
      CORE_NPCS.forEach((npc) => {
        allNpcStages[npc.id] = [0, 1, 2];
      });
      const allZones = WORLD_ZONES.map((z) => z.id);
      const nextMeta = mergeRunIntoGlobalMeta({
        discoveredZones: allZones,
        collectedWarmthIds: allWarmth,
        seenNpcStages: allNpcStages,
      });
      return {
        ...state,
        collectedWarmthIds: allWarmth,
        seenNpcStages: allNpcStages,
        discoveredZones: allZones,
        schoolIronGateUnlocked: true,
        globalMeta: nextMeta,
        toast: '[调试] 已解锁全套 10 则烟火志、7 位 NPC 三态图鉴与九大场景',
      };
    }
    case 'DEBUG_ENTER_MAHAVIRA_HALL': {
      const items = new Set(state.inventoryIds);
      [
        'item_oil_lamp',
        'item_cracked_tablet',
        'item_cinnabar_talisman',
        'item_annotated_sutra',
        'item_zhijing_notes',
        'item_temple_seal_map',
        'item_zhenxin_key',
      ].forEach((id) => items.add(id));
      return {
        ...state,
        appScreen: 'playing',
        currentAct: 5,
        bloodSeals: Math.max(state.bloodSeals, 2),
        templeStage: 2,
        inventoryIds: Array.from(items),
        currentZone: 'zone_2_mahavira_hall',
        pendingSpawn: { x: 0, z: 4.8 },
        bossPhase: 0,
        activeOverlay: null,
        dialogue: null,
        debugPanelOpen: false,
        toast: '[调试] 已空降第 5 幕 3D 大雄宝殿！靠近佛前莲台按 [E] 开启千手肉佛终战。',
      };
    }
    case 'RESET_SAVE': {
      clearProgressSave();
      const meta = loadGlobalMeta();
      return {
        ...createFreshRunState(meta, 'playing'),
        toast: '已重置进度存档（全局图鉴与结局成就仍永久保留）。',
      };
    }
    default:
      return state;
  }
}

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  toggleSpiritVision: (force?: boolean) => void;
  toggleWeather: () => void;
  teleportToZone: (zoneId: ZoneId, spawn?: { x: number; z: number }) => void;
  openOverlay: (overlay: ActiveOverlay) => void;
  closeOverlay: () => void;
  showDialogue: (dialogue: DialogueState | null) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(gameReducer, undefined, loadInitialState);

  const live=React.useRef(state);
  live.current=state;
  useEffect(()=>{
    const save=()=>live.current.appScreen!=='playing'||!!persistRunSnapshot(live.current);
    const desktop=(window as Window & {mingdengDesktop?:{onBeforeClose:(fn:()=>boolean)=>()=>void}}).mingdengDesktop;
    const off=desktop?.onBeforeClose(save);
    window.addEventListener('pagehide',save);
    return ()=>{off?.();window.removeEventListener('pagehide',save)};
  },[]);

  // Silent auto-save on key gameplay milestones while actively playing
  useEffect(() => {
    if (state.appScreen !== 'playing') return;
    const saved=persistRunSnapshot(state);
    window.dispatchEvent(new CustomEvent("lingfo:saved",{detail:saved}));
    mergeRunIntoGlobalMeta({
      discoveredZones: state.discoveredZones,
      collectedWarmthIds: state.collectedWarmthIds,
      seenNpcStages: state.seenNpcStages,
    });
  }, [
    state.appScreen,
    state.currentAct,
    state.bloodSeals,
    state.templeStage,
    state.weather,
    state.inventoryIds,
    state.consumables,
    state.quickConsumableSlots,
    state.coins,
    state.hellNotes,
    state.ownedEquipmentIds,
    state.equipped,
    state.seenNpcStages,
    state.claimedChoiceKeys,
    state.collectedWarmthIds,
    state.discoveredZones,
    state.currentZone,
    state.schoolIronGateUnlocked,
    state.templeCenserLit,
    state.solvedPuzzles,
    state.bossDefeated,
  ]);

  useEffect(() => {
    if (!state.toast) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'SET_TOAST', message: null });
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [state.toast]);

  // Yang drain during Spirit Vision (and Stage 2 Mahavira Hall paper effigies whisper drain!)
  useEffect(() => {
    if (state.appScreen !== 'playing') return;
    const interval = window.setInterval(() => {
      const pauseDrain = state.debugPanelOpen || !!state.dialogue || state.hp<=0 ||
        state.ceremony !== null ||
        (state.activeOverlay !== null && state.activeOverlay.type !== 'paperBride');
      if (pauseDrain) return;

      const stats = computeCharacterStats(state.equipped);
      const rainExtra = state.weather === 'rain' ? 1.15 : 1.0;

      if (state.bossPhase === 2) {
        // Stage 2 Mahavira Boss: 3 smiling paper effigies whisper & slowly drain Yang
        const whisperDrain = 1.65 * stats.yangDrainMultiplier;
        dispatch({ type: 'ADJUST_YANG', delta: -whisperDrain });
        return;
      }

      if (state.isSpiritVision) {
        const drain = 1.4 * rainExtra * stats.yangDrainMultiplier;
        dispatch({ type: 'ADJUST_YANG', delta: -drain });
      } else if (state.yang < state.maxYang && state.bossPhase === 0) {
        dispatch({ type: 'ADJUST_YANG', delta: 1.3 });
      }
    }, 450);
    return () => window.clearInterval(interval);
  }, [
    state.appScreen,
    state.isSpiritVision, state.debugPanelOpen,state.dialogue,state.hp,
    state.activeOverlay,
    state.ceremony,
    state.yang,
    state.maxYang,
    state.equipped,
    state.weather,
    state.bossPhase,
  ]);

  const toggleSpiritVision = useCallback((force?: boolean) => {
    dispatch({ type: 'TOGGLE_SPIRIT_VISION', force });
  }, []);

  const toggleWeather = useCallback(() => {
    dispatch({ type: 'TOGGLE_WEATHER' });
  }, []);

  const teleportToZone = useCallback((zoneId: ZoneId, spawn?: { x: number; z: number }) => {
    dispatch({ type: 'TELEPORT_ZONE', zoneId, spawn });
  }, []);

  const openOverlay = useCallback((overlay: ActiveOverlay) => {
    dispatch({ type: 'SET_OVERLAY', overlay });
  }, []);

  const closeOverlay = useCallback(() => {
    dispatch({ type: 'SET_OVERLAY', overlay: null });
  }, []);

  const showDialogue = useCallback((dialogue: DialogueState | null) => {
    dispatch({ type: 'SHOW_DIALOGUE', dialogue });
  }, []);

  return React.createElement(
    GameContext.Provider,
    {
      value: {
        state,
        dispatch,
        toggleSpiritVision,
        toggleWeather,
        teleportToZone,
        openOverlay,
        closeOverlay,
        showDialogue,
      },
    },
    children
  );
};

export function useGameStore() {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGameStore must be used inside GameProvider');
  }
  return ctx;
}
