import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import { ZoneId, WORLD_ZONES } from '../data/worldMap';
import { PaperBridePuzzleId } from '../data/questsAndGates';

export type WeatherMode = 'sunny' | 'rain' | 'ash';

export type ActiveOverlay =
  | null
  | { type: 'map' }
  | { type: 'codex' }
  | { type: 'prologue' }
  | { type: 'warmth'; memoryId: string }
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
  inventoryIds: string[];
  selectedSlot: number; // 0..4
  collectedWarmthIds: string[];
  discoveredZones: ZoneId[];
  currentZone: ZoneId;
  pendingSpawn: { x: number; z: number } | null;
  schoolIronGateUnlocked: boolean;
  templeCenserLit: boolean;
  solvedPuzzles: string[];
  activeOverlay: ActiveOverlay;
  dialogue: DialogueState | null;
  ceremony: BloodSealCeremonyState | null;
  toast: string | null;
  isMuted: boolean;
  debugPanelOpen: boolean;
}

const STORAGE_KEY = 'mingdengzhuan_lingfo_save_v2';

export const INITIAL_GAME_STATE: GameState = {
  currentAct: 1,
  bloodSeals: 0,
  templeStage: 0,
  isSpiritVision: false,
  weather: 'sunny',
  hp: 100,
  maxHp: 100,
  yang: 100,
  maxYang: 100,
  sanity: 92,
  maxSanity: 100,
  inventoryIds: ['item_oil_lamp'],
  selectedSlot: 0,
  collectedWarmthIds: [],
  discoveredZones: WORLD_ZONES.filter((z) => z.discoveredByDefault).map((z) => z.id),
  currentZone: 'zone_1_street',
  pendingSpawn: null,
  schoolIronGateUnlocked: false,
  templeCenserLit: false,
  solvedPuzzles: [],
  activeOverlay: null,
  dialogue: null,
  ceremony: null,
  toast: null,
  isMuted: false,
  debugPanelOpen: false,
};

type GameAction =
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
  | { type: 'SELECT_SLOT'; index: number }
  | { type: 'ADJUST_YANG'; delta: number }
  | { type: 'ADJUST_SANITY'; delta: number }
  | { type: 'SET_TOAST'; message: string | null }
  | { type: 'TOGGLE_MUTE' }
  | { type: 'TOGGLE_DEBUG_PANEL' }
  | { type: 'DEBUG_JUMP_ACT'; act: number }
  | { type: 'DEBUG_REFILL_VITALS' }
  | { type: 'DEBUG_GRANT_ALL_ITEMS' }
  | { type: 'RESET_SAVE' };

function loadPersistedState(): GameState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_GAME_STATE;
    const parsed = JSON.parse(raw) as Partial<GameState>;
    return {
      ...INITIAL_GAME_STATE,
      ...parsed,
      activeOverlay: null,
      dialogue: null,
      ceremony: null,
      toast: null,
      pendingSpawn: null,
      debugPanelOpen: false,
    };
  } catch {
    return INITIAL_GAME_STATE;
  }
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'TOGGLE_SPIRIT_VISION': {
      const next = action.force !== undefined ? action.force : !state.isSpiritVision;
      if (next && state.yang <= 4) {
        return {
          ...state,
          isSpiritVision: false,
          toast: '阳火微弱，暂无法开启黑猫灵视。稍候片刻即可回温。',
        };
      }
      return {
        ...state,
        isSpiritVision: next,
        toast: next
          ? '黑猫灵视已开：红白民俗真相与暗纹显形，阳火正在缓降'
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
      return {
        ...state,
        collectedWarmthIds: nextCollected,
        activeOverlay: { type: 'warmth', memoryId: action.memoryId },
        dialogue: null,
        toast: already ? state.toast : '已收录至《灵佛烟火志》',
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
    case 'SELECT_SLOT':
      return { ...state, selectedSlot: Math.max(0, Math.min(4, action.index)) };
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
    case 'TOGGLE_MUTE':
      return { ...state, isMuted: !state.isMuted };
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
      return {
        ...state,
        inventoryIds: allIds,
        schoolIronGateUnlocked: true,
        discoveredZones: discovered,
        toast: '[调试] 已发放全套主线信物并开放全部九区传送',
      };
    }
    case 'RESET_SAVE': {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      return {
        ...INITIAL_GAME_STATE,
        toast: '已重置存档，回到第 1 幕初始状态。',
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
  const [state, dispatch] = useReducer(gameReducer, undefined, loadPersistedState);

  useEffect(() => {
    try {
      const toSave = {
        currentAct: state.currentAct,
        bloodSeals: state.bloodSeals,
        templeStage: state.templeStage,
        weather: state.weather,
        hp: state.hp,
        yang: Math.round(state.yang),
        sanity: Math.round(state.sanity),
        inventoryIds: state.inventoryIds,
        collectedWarmthIds: state.collectedWarmthIds,
        discoveredZones: state.discoveredZones,
        currentZone: state.currentZone,
        schoolIronGateUnlocked: state.schoolIronGateUnlocked,
        templeCenserLit: state.templeCenserLit,
        solvedPuzzles: state.solvedPuzzles,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
    } catch {
      // ignore storage errors
    }
  }, [
    state.currentAct,
    state.bloodSeals,
    state.templeStage,
    state.weather,
    state.hp,
    state.yang,
    state.sanity,
    state.inventoryIds,
    state.collectedWarmthIds,
    state.discoveredZones,
    state.currentZone,
    state.schoolIronGateUnlocked,
    state.templeCenserLit,
    state.solvedPuzzles,
  ]);

  useEffect(() => {
    if (!state.toast) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: 'SET_TOAST', message: null });
    }, 3600);
    return () => window.clearTimeout(timer);
  }, [state.toast]);

  // Yang drain during Spirit Vision (including inside Paper Bride close-ups!) and gentle recovery outside
  useEffect(() => {
    const interval = window.setInterval(() => {
      const pauseDrain =
        state.ceremony !== null ||
        (state.activeOverlay !== null && state.activeOverlay.type !== 'paperBride');
      if (pauseDrain) return;

      if (state.isSpiritVision) {
        dispatch({ type: 'ADJUST_YANG', delta: -1.4 });
      } else if (state.yang < state.maxYang) {
        dispatch({ type: 'ADJUST_YANG', delta: 1.2 });
      }
    }, 450);
    return () => window.clearInterval(interval);
  }, [state.isSpiritVision, state.activeOverlay, state.ceremony, state.yang, state.maxYang]);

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
